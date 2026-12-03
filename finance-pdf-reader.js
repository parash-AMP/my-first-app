/* PDF bytes and extracted text stay in this browser. PDF.js is bundled with AMP. */
(function(root){
  'use strict';
  const directory='./vendor/pdfjs-5.6.205/';
  const maxSize=15*1024*1024;
  const maxPages=40;
  let library;

  function getLibrary(){
    if(!library){
      library=import('./vendor/pdfjs-5.6.205/pdf.min.mjs').then(pdf=>{
        pdf.GlobalWorkerOptions.workerSrc=new URL(directory+'pdf.worker.min.mjs',document.baseURI).href;
        return pdf;
      }).catch(error=>{library=undefined;throw error;});
    }
    return library;
  }

  function linesFrom(items,viewport){
    const tokens=items.filter(item=>typeof item.str==='string'&&item.str.trim()&&Array.isArray(item.transform))
      .map(item=>{
        const [x,y]=viewport.convertToViewportPoint(item.transform[4],item.transform[5]);
        return {text:item.str,x,y,width:Math.abs(item.width)||0};
      }).sort((a,b)=>a.y-b.y||a.x-b.x);
    const lines=[];
    for(const item of tokens){
      const previous=lines.at(-1);
      if(previous&&Math.abs(item.y-previous.y)<=2)previous.items.push(item);
      else lines.push({y:item.y,items:[item]});
    }
    return lines.map(line=>{
      line.items.sort((a,b)=>a.x-b.x);
      let text='',end=null;
      for(const item of line.items){
        if(end!==null&&item.x-end>1&&!/\s$/.test(text)&&!/^\s/.test(item.text))text+=' ';
        text+=item.text;
        end=item.x+item.width;
      }
      return {text:text.trim(),items:line.items};
    });
  }

  async function read(file){
    if(!file||!file.size||file.size>maxSize)throw Error('Choose a PDF under 15 MB.');
    const bytes=new Uint8Array(await file.arrayBuffer());
    const signature=new TextDecoder().decode(bytes.subarray(0,1024));
    if(!signature.includes('%PDF-'))throw Error('This file does not contain a readable PDF.');
    const pdf=await getLibrary();
    const task=pdf.getDocument({
      data:bytes,isEvalSupported:false,useWasm:false,stopAtErrors:true,enableXfa:false,
      standardFontDataUrl:new URL(directory+'standard_fonts/',document.baseURI).href
    });
    try{
      const documentPdf=await task.promise;
      if(documentPdf.numPages>maxPages)throw Error('Use a statement or payslip of up to 40 pages.');
      const pages=[];
      for(let number=1;number<=documentPdf.numPages;number++){
        const page=await documentPdf.getPage(number);
        const content=await page.getTextContent();
        pages.push({page:number,lines:linesFrom(content.items,page.getViewport({scale:1}))});
        page.cleanup();
      }
      if(pages.some(page=>!page.lines.length))throw Error('At least one page has no selectable text. Use the original digital PDF or a bank CSV.');
      if(pages.some(page=>page.lines.some(line=>line.text.includes('\uFFFD'))))throw Error('Some characters in this PDF could not be read safely. Use the original digital PDF or a bank CSV.');
      return pages;
    }catch(error){
      if(error.name==='PasswordException')throw Error('This PDF is password-protected. Save an unlocked copy on your device and try again.');
      if(error.name==='InvalidPDFException'||error.name==='FormatError')throw Error('This PDF could not be read safely. Try a fresh copy.');
      throw error;
    }finally{
      await task.destroy();
    }
  }

  const isPdf=file=>file?.type==='application/pdf'||/\.pdf$/i.test(file?.name||'');
  root.AMPFinancePdfReader={read,isPdf};
})(globalThis);

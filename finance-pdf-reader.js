/* PDF bytes and extracted text stay in this browser. PDF.js is bundled with AMP. */
(function(root){
  'use strict';
  const directory='./vendor/pdfjs-5.6.205/';
  const ocrDirectory='./vendor/tesseract-7.0.0/';
  const maxSize=15*1024*1024;
  const maxPages=40;
  let library,ocrLibrary;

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
      });
    return groupLines(tokens);
  }

  function groupLines(tokens){
    tokens.sort((a,b)=>a.y-b.y||a.x-b.x);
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
      return {text:text.trim(),items:line.items,weakNumbers:line.items.some(item=>item.confidence<85&&/\d/.test(item.text))};
    });
  }

  function getOcr(){
    if(!ocrLibrary)ocrLibrary=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=new URL(ocrDirectory+'tesseract.min.js',document.baseURI).href;
      script.onload=()=>root.Tesseract?resolve(root.Tesseract):reject(Error('The PDF scanner could not start.'));
      script.onerror=()=>reject(Error('The PDF scanner could not load. Open AMP online and try again.'));
      document.head.append(script);
    }).catch(error=>{ocrLibrary=undefined;throw error;});
    return ocrLibrary;
  }

  async function createScanner(){
    const ocr=await getOcr();
    const base=new URL(ocrDirectory,document.baseURI);
    const worker=await new Promise((resolve,reject)=>{
      ocr.createWorker('eng',1,{
        workerPath:new URL('worker.min.js',base).href,
        corePath:new URL('tesseract-core-lstm.wasm.js',base).href,
        langPath:base.href,workerBlobURL:false,cacheMethod:'none',gzip:true,
        errorHandler:()=>reject(Error('The PDF scanner could not process this file. Try a clearer copy.'))
      }).then(resolve,reject);
    });
    try{
      await worker.setParameters({tessedit_pageseg_mode:ocr.PSM.SPARSE_TEXT});
      return worker;
    }catch(error){
      await worker.terminate();
      throw error;
    }
  }

  async function scanPage(page,worker){
    const base=page.getViewport({scale:1});
    const scale=Math.min(3,2600/Math.max(base.width,base.height));
    const viewport=page.getViewport({scale});
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(viewport.width);
    canvas.height=Math.ceil(viewport.height);
    try{
      await page.render({canvas,viewport,background:'#ffffff'}).promise;
      const {data}=await worker.recognize(canvas,{}, {blocks:true});
      const tokens=(data.blocks||[]).flatMap(block=>block.paragraphs.flatMap(paragraph=>paragraph.lines.flatMap(line=>line.words.map(word=>({
        text:word.text,x:word.bbox.x0/scale,y:word.bbox.y1/scale,width:(word.bbox.x1-word.bbox.x0)/scale,confidence:word.confidence
      })))));
      return groupLines(tokens.filter(item=>item.text.trim()));
    }finally{
      canvas.width=canvas.height=0;
    }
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
    let scanner,scannedPages=0;
    try{
      const documentPdf=await task.promise;
      if(documentPdf.numPages>maxPages)throw Error('Use a statement or payslip of up to 40 pages.');
      const pages=[];
      for(let number=1;number<=documentPdf.numPages;number++){
        const page=await documentPdf.getPage(number);
        const content=await page.getTextContent();
        let lines=linesFrom(content.items,page.getViewport({scale:1}));
        const scanned=lines.reduce((count,line)=>count+line.text.replace(/\s/g,'').length,0)<24;
        if(scanned){
          if(++scannedPages>12)throw Error('Split scanned PDFs into groups of up to 12 pages.');
          scanner??=await createScanner();
          lines=await scanPage(page,scanner);
        }
        if(!lines.length)throw Error('No readable text was found on page '+number+'. Try a clearer copy.');
        pages.push({page:number,lines,scanned});
        page.cleanup();
      }
      if(pages.some(page=>page.lines.some(line=>line.text.includes('\uFFFD'))))throw Error('Some characters in this PDF could not be read safely. Use the original digital PDF or a bank CSV.');
      return pages;
    }catch(error){
      if(error.name==='PasswordException')throw Error('This PDF is password-protected. Save an unlocked copy on your device and try again.');
      if(error.name==='InvalidPDFException'||error.name==='FormatError')throw Error('This PDF could not be read safely. Try a fresh copy.');
      throw error;
    }finally{
      if(scanner)await scanner.terminate();
      await task.destroy();
    }
  }

  const isPdf=file=>file?.type==='application/pdf'||/\.pdf$/i.test(file?.name||'');
  root.AMPFinancePdfReader={read,isPdf};
})(globalThis);

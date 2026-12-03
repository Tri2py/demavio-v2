import { NextRequest,NextResponse } from "next/server";
import { readMedia } from "@/server/uploads";
export const runtime="nodejs";
export async function GET(req:NextRequest,{params}:{params:Promise<{path:string[]}>}){
  try{
    const {bytes,mime}=await readMedia((await params).path.join("/"));
    const headers = {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Cache-Control": "public, max-age=86400",
      "Accept-Ranges": "bytes",
    };
    const range=req.headers.get("range");
    if(range){
      const match=/^bytes=(\d*)-(\d*)$/.exec(range);
      if(!match)return new NextResponse(null,{status:416,headers:{"Content-Range":`bytes */${bytes.length}`}});
      const start=match[1]?Number(match[1]):Math.max(0,bytes.length-Number(match[2]));
      const end=match[1]&&match[2]?Math.min(Number(match[2]),bytes.length-1):bytes.length-1;
      if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=bytes.length)return new NextResponse(null,{status:416,headers:{"Content-Range":`bytes */${bytes.length}`}});
      return new NextResponse(new Uint8Array(bytes.subarray(start,end+1)),{status:206,headers:{...headers,"Content-Range":`bytes ${start}-${end}/${bytes.length}`,"Content-Length":String(end-start+1)}});
    }
    return new NextResponse(new Uint8Array(bytes),{headers:{...headers,"Content-Length":String(bytes.length)}});
  }catch{return new NextResponse("Not found",{status:404});}
}

import {NextRequest,NextResponse} from "next/server";
import {intake} from "../intake";
export const revalidate=1800;
export async function GET(request:NextRequest){
  const lang=request.nextUrl.searchParams.get("lang")==="fr"?"fr":"en";
  const {notices,sources}=await intake(lang,true);
  return NextResponse.json({notices,sources},{status:notices.length?200:503});
}

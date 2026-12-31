import { NextRequest,NextResponse } from "next/server";
import {businessReports} from "../disclosures";

export function GET(request:NextRequest){
  const now=new Date();
  const reports=businessReports(request.nextUrl.searchParams.get("lang")==="fr"?"fr":"en",now);
  return NextResponse.json({asOf:now.toISOString().slice(0,10),locationRole:"business_city",dateBasis:"public_report",reports});
}

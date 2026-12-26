import type { Metadata } from "next";
import "./globals.css";
import "./earth.css";
import "./earth-live.css";
import "./earth-timeline.css";
export const metadata:Metadata={title:"Canada Earth Observatory | A Living View of Canada",description:"Explore weather, Earth systems, wildfires, oceans and climate across Canada's provinces and territories through transparent public data."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en-CA"><body>{children}</body></html>}

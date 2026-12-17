import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import PartnerGate from './PartnerGate';
export const metadata:Metadata={title:'Zeshu Partner',robots:{index:false,follow:false},manifest:'/partner.webmanifest'};
export default function PartnerLayout({children}:{children:ReactNode}){return <PartnerGate>{children}</PartnerGate>;}

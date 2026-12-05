import './style.css';
import type {Metadata} from 'next';
export const metadata:Metadata={title:'MotionMint | AI Concept Lab',description:'Turn upper-body movement into a reusable 3D animation.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}

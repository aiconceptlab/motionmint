import type {NextConfig} from 'next';
const basePath=process.env.MOTIONMINT_BASE_PATH||'';
const config:NextConfig={output:'export',basePath,env:{NEXT_PUBLIC_BASE_PATH:basePath},devIndicators:false};
export default config;

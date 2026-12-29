/// <reference types="vite/client" />

declare module 'virtual:fire-safety-resources' {
  const resources: {
    links: Record<string, {
      library: string; handover: string; faq: string; workload: string; adoption: string; quote: string;
      lighting: string;
      quoteFields: {
        sites: string; monthly: string; tasks: string; records: string;
        choices: string[]; systems: string[]; unknown: string;
      };
      worksheet: { path: string; label: string };
      download: { url: string; label: string };
    }>;
    demoVideo: { content: string; thumbnail: string; duration: number; uploadDate: string };
  };
  export default resources;
}

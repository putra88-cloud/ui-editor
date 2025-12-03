import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import TableFormatView from './Editor'
const queryClient = new QueryClient();
const rootEl = document.getElementById('sample');
if (rootEl) {
  createRoot(rootEl).render(
    <QueryClientProvider client={queryClient}>
      <TableFormatView />
    </QueryClientProvider>
  );
}

export function mountTableEditor(domNode, props = {}) {
  const root = createRoot(domNode);
  root.render(
    <QueryClientProvider client={queryClient}>
      <TableFormatView {...props} />
    </QueryClientProvider> 
  );
  return () => root.unmount();
}

if (typeof window !== 'undefined') {
  window.RemoteApp = window.RemoteApp || {};
  window.RemoteApp.mountTableEditor = mountTableEditor;
} 
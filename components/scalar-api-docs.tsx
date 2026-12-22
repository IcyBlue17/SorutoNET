"use client";

import { ApiReferenceReact } from "@scalar/api-reference-react";
import "@scalar/api-reference-react/style.css";

export function ScalarApiDocs() {
  return (
    <div className="scalar-docs-root">
      <ApiReferenceReact
        configuration={{
          url: "/api/openapi.json",
          layout: "modern",
          theme: "default",
          forceDarkModeState: "light",
          hideDarkModeToggle: true,
          hideClientButton: true,
          defaultHttpClient: { targetKey: "js", clientKey: "fetch" },
          showSidebar: true,
          searchHotKey: "k",
          customCss: ":root { --scalar-header-height: 56px; }",
        }}
      />
    </div>
  );
}

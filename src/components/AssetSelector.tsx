
"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const ASSETS = ["GOLD", "OIL", "STOCKS"] as const;

interface AssetSelectorProps {
  currentAsset: string;
  onAssetChange: (asset: string) => void;
}

export default function AssetSelector({ currentAsset, onAssetChange }: AssetSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-900/30 border border-blue-500/50 rounded hover:bg-blue-800/50 transition-colors text-blue-400 font-bold"
      >
        ASSET: {currentAsset}
        <ChevronDown className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="absolute top-12 left-0 z-50 w-full min-w-[140px] bg-gray-900 border border-gray-700 rounded shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {ASSETS.map((asset) => (
            <button
              key={asset}
              onClick={() => {
                onAssetChange(asset);
                setIsOpen(false);
              }}
              className={cn(
                "w-full text-left px-4 py-2 text-sm hover:bg-gray-800 transition-colors flex items-center justify-between",
                asset === currentAsset ? "text-blue-400 bg-blue-900/20" : "text-gray-300"
              )}
            >
              {asset}
              {asset === currentAsset && <Check className="w-3 h-3" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

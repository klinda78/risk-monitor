
"use client";

import { useMemo, useState } from "react";
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceArea
} from "recharts";
import { format } from "date-fns";
import { AnalysisPoint, RiskState } from "@/types";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface TrendsChartProps {
  data: AnalysisPoint[];
  onPointDoubleClick: (point: AnalysisPoint) => void;
}

const RiskColors: Record<RiskState, string> = {
  NEUTRAL: "#1f2937", // Gray-800
  DEFENSIVE: "#ca8a04", // Yellow-600
  PROTECT: "#ea580c", // Orange-600
  CRITICAL: "#dc2626", // Red-600
};

const RiskOpacities: Record<RiskState, number> = {
  NEUTRAL: 0.1,
  DEFENSIVE: 0.2,
  PROTECT: 0.3,
  CRITICAL: 0.4,
};

export default function TrendsChart({ data, onPointDoubleClick }: TrendsChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<AnalysisPoint | null>(null);

  // Memoize the chart data to prevent unnecessary re-renders
  // We also need to calculate the background regions based on risk state transitions
  const backgroundRegions = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    // Group consecutive points with same risk state into regions
    const regions: Array<{ start: string, end: string, state: RiskState }> = [];
    let currentRegion = { start: data[0].date, end: data[0].date, state: data[0].riskState };
    
    for (let i = 1; i < data.length; i++) {
        const point = data[i];
        if (point.riskState !== currentRegion.state) {
            // End current region
            regions.push(currentRegion);
            // Start new region
            currentRegion = { start: point.date, end: point.date, state: point.riskState };
        } else {
            // Extend current region
            currentRegion.end = point.date;
        }
    }
    regions.push(currentRegion);
    return regions;
  }, [data]);

  return (
    <div className="w-full h-full relative group cursor-crosshair">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
          onMouseMove={(e: any) => {
            if (e && e.activePayload && e.activePayload[0]) {
                setHoveredPoint(e.activePayload[0].payload);
            }
          }}
          onDoubleClick={() => {
            if (hoveredPoint) {
                console.log("Chart double-clicked point:", hoveredPoint);
                onPointDoubleClick(hoveredPoint);
            }
          }}
          // Recharts sometimes requires interactions to be explicit
          onClick={(e: any) => {
              if (e && e.activePayload && e.activePayload[0]) {
                   // Optional: enable single click too if desired
              }
          }}
        >
          <defs>
            <linearGradient id="colorAttention" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
            </linearGradient>
          </defs>
          
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
          
          <XAxis 
            dataKey="date" 
            tickFormatter={(str) => format(new Date(str), "MMM yy")} 
            stroke="#9ca3af"
            minTickGap={30}
          />
          
          {/* Left Axis: Price */}
          <YAxis 
            yAxisId="left" 
            orientation="left" 
            stroke="#fbbf24" // Amber for Gold
            domain={['auto', 'auto']}
            tickFormatter={(val) => `$${val}`}
          />
          
          {/* Right Axis: Attention Percentile (0-100) */}
          <YAxis 
            yAxisId="right" 
            orientation="right" 
            stroke="#8884d8" 
            domain={[0, 100]}
            tickFormatter={(val) => `${val}%`}
          />
          
          <Tooltip 
            contentStyle={{ backgroundColor: "#111827", borderColor: "#374151", color: "#f3f4f6" }}
            itemStyle={{ color: "#d1d5db" }}
            labelFormatter={(label) => format(new Date(label), "MMM dd, yyyy")}
          />
          
          <Legend />

          {/* Background Risk Regions */}
          {backgroundRegions.map((region, idx) => (
            <ReferenceArea
                key={idx}
                x1={region.start}
                x2={region.end}
                yAxisId="right"
                fill={RiskColors[region.state]}
                fillOpacity={RiskOpacities[region.state]}
            />
          ))}

          {/* Data Lines */}
          <Area 
            yAxisId="right" 
            type="monotone" 
            dataKey="percentile" 
            stroke="#8884d8" 
            fillOpacity={1} 
            fill="url(#colorAttention)" 
            name="Attention Percentile"
          />
          
          <Line 
            yAxisId="left" 
            type="monotone" 
            dataKey="price" 
            stroke="#fbbf24" 
            strokeWidth={2} 
            dot={false}
            name="Asset Price" 
          />
          
        </ComposedChart>
      </ResponsiveContainer>
      
      {/* Heads-Up Display (Custom Status Overlay) */}
      {hoveredPoint && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur border border-gray-700 p-2 rounded shadow-xl flex items-center gap-4 pointer-events-none transition-opacity duration-200">
            <div className="flex flex-col items-center">
                <span className="text-[10px] text-gray-400 uppercase">Status</span>
                <span className={cn(
                    "text-sm font-bold px-2 py-0.5 rounded",
                    hoveredPoint.riskState === 'CRITICAL' ? "bg-red-500/20 text-red-500" :
                    hoveredPoint.riskState === 'PROTECT' ? "bg-orange-500/20 text-orange-500" :
                    hoveredPoint.riskState === 'DEFENSIVE' ? "bg-yellow-500/20 text-yellow-500" :
                    "bg-gray-500/20 text-gray-400"
                )}>
                    {hoveredPoint.riskState}
                </span>
            </div>
            
            <div className="w-px h-8 bg-gray-700"></div>
            
            <div className="flex flex-col items-center">
                <span className="text-[10px] text-gray-400 uppercase">Attention</span>
                <span className="text-sm font-mono text-purple-400">
                    P{hoveredPoint.percentile.toFixed(0)}
                </span>
            </div>

            {hoveredPoint.isHookTriggered && (
                <>
                    <div className="w-px h-8 bg-gray-700"></div>
                    <div className="flex flex-col items-center animate-pulse">
                        <span className="text-[10px] text-red-400 uppercase">TRIGGER</span>
                        <span className="text-sm font-bold text-red-500">ACTIVE</span>
                    </div>
                </>
            )}
            
            <div className="w-px h-8 bg-gray-700"></div>
            <div className="text-[10px] text-gray-500 italic">Double-click for details</div>
        </div>
      )}
    </div>
  );
}

// Utility for clean class merging
function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

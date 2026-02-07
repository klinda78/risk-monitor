
"use client";

import { useMemo, useState } from "react";
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceArea,
  Scatter
} from "recharts";
import { format } from "date-fns";
import { AnalysisPoint } from "@/types";

interface HistoricalContextProps {
  data: AnalysisPoint[];
  currentRange: { start: string, end: string };
  onRangeSelect: (start: string, end: string) => void;
}

const REGIMES = [
  { name: "Noise", color: "#374151", opacity: 0.1, y1: 0, y2: 70 },
  { name: "Warming Up", color: "#ca8a04", opacity: 0.15, y1: 70, y2: 85 },
  { name: "Pre-Critical", color: "#ea580c", opacity: 0.2, y1: 85, y2: 90 },
  { name: "Extreme Crowding", color: "#dc2626", opacity: 0.25, y1: 90, y2: 100 },
];

export default function HistoricalContext({ data, currentRange, onRangeSelect }: HistoricalContextProps) {
  const [clickStep, setClickStep] = useState<0 | 1>(0);
  const [selection, setSelection] = useState<{ start: string | null, end: string | null }>({ start: null, end: null });

  // Identify Peaks for Annotation
  const peaks = useMemo(() => {
    // Simple local maxima detection on percentile
    const p: AnalysisPoint[] = [];
    for (let i = 1; i < data.length - 1; i++) {
        if (data[i].percentile > data[i-1].percentile && data[i].percentile > data[i+1].percentile) {
            // Filter for significant peaks only (>75)
            if (data[i].percentile > 75) {
                p.push(data[i]);
            }
        }
    }
    return p;
  }, [data]);

  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const handleMouseMove = (e: any) => {
      if (e?.activePayload?.[0]?.payload?.date) {
          setHoveredDate(e.activePayload[0].payload.date);
      }
  };

  const handleChartClick = (e: any) => {
      // DEBUG: Log the full event to understand what Recharts is sending
      console.log("Chart Click Event:", e);

      let date = null;

      // Strategy 1: Active Payload (The specific data point hovered)
      if (e?.activePayload?.[0]?.payload?.date) {
          date = e.activePayload[0].payload.date;
      } 
      // Strategy 2: Active Label (The X-Axis value closest to cursor)
      else if (e?.activeLabel) {
          date = e.activeLabel;
      }
      // Strategy 3: Fallback to hovered state
      else if (hoveredDate) {
          date = hoveredDate;
      }

      if (!date) {
          console.warn("Could not resolve date from click.");
          return;
      }

      console.log("Resolved Click Date:", date);

      if (clickStep === 0) {
          setSelection({ start: date, end: null });
          setClickStep(1);
      } else {
          const start = selection.start || date;
          const end = date;
          
          const d1 = new Date(start).getTime();
          const d2 = new Date(end).getTime();
          
          // Validation: Ensure we actually have numbers
          if (isNaN(d1) || isNaN(d2)) {
              console.error("Invalid dates selected:", start, end);
              return;
          }
          
          const finalStart = d1 < d2 ? start : end;
          const finalEnd = d1 < d2 ? end : start;
          
          setSelection({ start: finalStart, end: finalEnd });
          setClickStep(0);
          onRangeSelect(finalStart, finalEnd);
      }
  };

  // Chart 1: Historical Reference Data (Strictly 2020-2024)
  const chart1Data = useMemo(() => {
    const start = new Date("2020-01-01").getTime();
    const end = new Date("2024-12-31").getTime();
    
    return data.filter(d => {
        const t = new Date(d.date).getTime();
        return t >= start && t <= end;
    });
  }, [data]);

  const filteredData = useMemo(() => {
     if (!currentRange.start || !currentRange.end) return data;
     
     const start = new Date(currentRange.start).getTime();
     const end = new Date(currentRange.end).getTime();
     
     return data.filter(d => {
         const t = new Date(d.date).getTime();
         return t >= start && t <= end;
     });
  }, [data, currentRange]);

  return (
    <div className="w-full h-full flex flex-col gap-4">
      
      {/* 1. Price Context Chart (Selection) - Reference Period 2020-2024 */}
      <div className="bg-gray-900/40 p-4 rounded h-1/2 flex flex-col cursor-crosshair border border-gray-800 backdrop-blur-sm shadow-xl">
          <div className="flex justify-between items-center mb-2">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                 <span className="w-4 h-4 bg-gray-800 rounded-full flex items-center justify-center text-[10px] text-white">1</span>
                 Historical Reference Period (2020-2024)
              </h3>
              <div className="text-[10px] text-gray-500 font-mono">
                  {clickStep === 1 ? <span className="text-yellow-500 animate-pulse">Click End Point...</span> : 
                   selection.start && selection.end ? <span className="text-blue-400">Baseline Set: {selection.start} - {selection.end}</span> : 
                   "Click two points to define Attention Regime baseline"}
              </div>
          </div>
          
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart 
                data={chart1Data} 
                onMouseMove={handleMouseMove}
                onClick={handleChartClick}
                style={{ cursor: "crosshair" }}
            >
               <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
               <XAxis dataKey="date" tickFormatter={(str) => format(new Date(str), "yy")} stroke="#9ca3af" />
               <YAxis yAxisId="left" stroke="#fbbf24" tickFormatter={(v) => `${v}`} width={40} />
               
               <Tooltip 
                 trigger="hover"
                 cursor={{ stroke: '#3b82f6', strokeWidth: 1 }}
                 contentStyle={{ backgroundColor: "#111827", borderColor: "#374151" }} 
                 labelFormatter={(l) => format(new Date(l), "MMM dd, yyyy")} 
               />
               
               <Line 
                    yAxisId="left" 
                    type="monotone" 
                    dataKey="price" 
                    stroke="#fbbf24" 
                    strokeWidth={2} 
                    dot={{ r: 0, strokeWidth: 4 }} // Invisible large touch target
                    activeDot={{ r: 6, cursor: 'pointer' }} // Visible active dot
                    name="Asset Price (Click to Select)" 
                    isAnimationActive={false} // Disable animation to prevent hit testing lag
                />
               
               {/* Selection Highlight */}
               {(selection.start || clickStep === 1) && (
                   <ReferenceArea 
                      yAxisId="left"
                      x1={selection.start || undefined} 
                      x2={selection.end || (clickStep === 1 ? undefined : selection.start!) } 
                      strokeOpacity={0.3} 
                      fill="#3b82f6" 
                      fillOpacity={0.1} 
                    />
               )}
            </ComposedChart>
          </ResponsiveContainer>
      </div>

      {/* 2. Resulting Regime Analysis */}
      <div className="bg-gray-900/40 p-4 rounded h-1/2 flex flex-col border border-gray-800 backdrop-blur-sm shadow-xl">
          <div className="flex justify-between items-center mb-2">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                 <span className="w-4 h-4 bg-gray-800 rounded-full flex items-center justify-center text-[10px] text-white">2</span>
                 Attention Regime: {currentRange.start} to {currentRange.end}
              </h3>
          </div>

          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={filteredData}
              margin={{ top: 20, right: 30, bottom: 20, left: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
              
              <XAxis 
                dataKey="date" 
                tickFormatter={(str) => format(new Date(str), "yy")} 
                stroke="#9ca3af"
                minTickGap={50}
              />
              
              <YAxis 
                stroke="#9ca3af"
                domain={[0, 100]}
                tickFormatter={(val) => `P${val}`}
                // label={{ value: 'Attention Percentile', angle: -90, position: 'insideLeft', fill: '#6b7280' }}
              />
    
              <Tooltip 
                contentStyle={{ backgroundColor: "#111827", borderColor: "#374151", color: "#f3f4f6" }}
                labelFormatter={(label) => format(new Date(label), "MMM dd, yyyy")}
              />
    
              {/* Regime Background Bands */}
              {REGIMES.map((regime) => (
                <ReferenceArea
                    key={regime.name}
                    y1={regime.y1}
                    y2={regime.y2}
                    fill={regime.color}
                    fillOpacity={regime.opacity}
                    label={{ 
                        value: regime.name, 
                        position: 'insideRight', 
                        fill: regime.color, 
                        fontSize: 10,
                        opacity: 0.8
                    }}
                />
              ))}
    
              {/* Attention Index (Percentile) */}
              <Line 
                type="monotone" 
                dataKey="percentile" 
                stroke="#8b5cf6" 
                strokeWidth={3} 
                dot={false}
                name="Attention Regime (P0-100)"
              />
    
              {/* Raw Keyword Trend (Normalized to 0-100) */}
              <Line 
                type="monotone" 
                dataKey="attention" 
                stroke="#6366f1" 
                strokeWidth={1} 
                strokeDasharray="5 5"
                dot={false}
                name="Raw Trend Data"
              />
    
              {/* Peak Annotations */}
              <Scatter 
                data={peaks} 
                fill="#fbbf24" 
                line={false} 
                shape="circle"
                name="Significant Peaks"
              />
    
            </ComposedChart>
          </ResponsiveContainer>
      </div>
    </div>
  );
}

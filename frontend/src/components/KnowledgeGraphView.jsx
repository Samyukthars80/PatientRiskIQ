import React, { useState, useEffect, useRef } from 'react';
import { Layers, Activity, Users, AlertTriangle, ShieldAlert, Sparkles, Move } from 'lucide-react';
import { getKnowledgeGraph } from '../api';
import axios from 'axios';

import { useNavigate } from 'react-router-dom';

const CATEGORY_COLORS = {
  'Cardiovascular': '#3B82F6', // Blue
  'Metabolic': '#6366F1',      // Indigo
  'Respiratory': '#10B981',    // Emerald
  'Renal': '#F59E0B',          // Amber
  'Oncology': '#EF4444',       // Red
  'Infectious': '#EC4899',     // Pink
  'Mental Health': '#8B5CF6',  // Purple
  'General': '#9CA3AF',        // Gray
  'Preventive': '#06B6D4'      // Cyan
};

function KnowledgeGraphView({ onDiseaseSelect }) {
  const navigate = useNavigate();
  const [graphData, setGraphData] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [nodeCohortInfo, setNodeCohortInfo] = useState(null);
  const [loadingGraph, setLoadingGraph] = useState(true);
  const [loadingCohort, setLoadingCohort] = useState(false);
  const [error, setError] = useState(null);

  // SVG Size
  const width = 800;
  const height = 500;

  // Physics Simulation Refs
  const [nodes, setNodes] = useState([]);
  const [links, setLinks] = useState([]);
  const simulationRef = useRef(null);
  const draggedNodeRef = useRef(null);

  useEffect(() => {
    const loadGraph = async () => {
      try {
        setLoadingGraph(true);
        const data = await getKnowledgeGraph();
        setGraphData(data);
        
        // Initialize positions randomly in the center
        const initNodes = data.nodes.map(n => ({
          ...n,
          x: width / 2 + (Math.random() - 0.5) * 200,
          y: height / 2 + (Math.random() - 0.5) * 200,
          vx: 0,
          vy: 0
        }));

        setNodes(initNodes);
        setLinks(data.links);
        
        if (initNodes.length > 0) {
          // Select first node (e.g. Diabetes E11.9)
          const firstNode = initNodes.find(n => n.id === 'E11.9') || initNodes[0];
          setSelectedNode(firstNode);
        }
      } catch (err) {
        console.error(err);
        setError("Failed to load Knowledge Graph. Make sure the API server is running.");
      } finally {
        setLoadingGraph(false);
      }
    };
    loadGraph();
  }, []);

  // Fetch cohort info whenever a node is selected
  useEffect(() => {
    if (!selectedNode) return;
    
    const loadCohort = async () => {
      try {
        setLoadingCohort(true);
        const response = await axios.get(`http://localhost:8000/api/population/diseases/${selectedNode.id}`);
        setNodeCohortInfo(response.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingCohort(false);
      }
    };
    loadCohort();
  }, [selectedNode]);

  // Physics loop using requestAnimationFrame
  useEffect(() => {
    if (nodes.length === 0) return;

    const step = () => {
      setNodes(prevNodes => {
        if (prevNodes.length === 0) return prevNodes;

        // Clone nodes to update velocities and positions
        const nextNodes = prevNodes.map(n => ({ ...n }));
        const nodeMap = {};
        nextNodes.forEach(n => { nodeMap[n.id] = n; });

        const kRestLength = 120;
        const kStrength = 0.05;
        const kRepulsion = 1500;
        const kGravity = 0.02;

        // 1. Link Attractive Forces
        links.forEach(link => {
          const sourceNode = nodeMap[link.source];
          const targetNode = nodeMap[link.target];
          if (!sourceNode || !targetNode) return;

          const dx = targetNode.x - sourceNode.x;
          const dy = targetNode.y - sourceNode.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1.0;

          // Force is proportional to co-occurrence weight
          const w = link.co_occurrence_weight;
          const force = (dist - kRestLength) * kStrength * w;
          
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          if (sourceNode !== draggedNodeRef.current) {
            sourceNode.vx += fx;
            sourceNode.vy += fy;
          }
          if (targetNode !== draggedNodeRef.current) {
            targetNode.vx -= fx;
            targetNode.vy -= fy;
          }
        });

        // 2. Pairwise Repulsive Forces (Nodes don't overlap)
        for (let i = 0; i < nextNodes.length; i++) {
          const nodeA = nextNodes[i];
          for (let j = i + 1; j < nextNodes.length; j++) {
            const nodeB = nextNodes[j];

            const dx = nodeB.x - nodeA.x;
            const dy = nodeB.y - nodeA.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1.0;

            const repForce = kRepulsion / (dist * dist);
            const fx = (dx / dist) * repForce;
            const fy = (dy / dist) * repForce;

            if (nodeA !== draggedNodeRef.current) {
              nodeA.vx -= fx;
              nodeA.vy -= fy;
            }
            if (nodeB !== draggedNodeRef.current) {
              nodeB.vx += fx;
              nodeB.vy += fy;
            }
          }
        }

        // 3. Gravity Pull to Center & Update Position
        nextNodes.forEach(n => {
          if (n === draggedNodeRef.current) return;

          // Pull to center
          n.vx += (width / 2 - n.x) * kGravity;
          n.vy += (height / 2 - n.y) * kGravity;

          // Update position
          n.x += n.vx;
          n.y += n.vy;

          // Damping
          n.vx *= 0.8;
          n.vy *= 0.8;

          // Keep in bounds
          n.x = Math.max(20, Math.min(width - 20, n.x));
          n.y = Math.max(20, Math.min(height - 20, n.y));
        });

        return nextNodes;
      });

      simulationRef.current = requestAnimationFrame(step);
    };

    simulationRef.current = requestAnimationFrame(step);

    return () => {
      if (simulationRef.current) {
        cancelAnimationFrame(simulationRef.current);
      }
    };
  }, [links]);

  // Handle Dragging
  const handleMouseDown = (e, node) => {
    draggedNodeRef.current = node;
  };

  const handleMouseMove = (e) => {
    if (!draggedNodeRef.current) return;
    
    // Get cursor relative coordinates of SVG
    const svg = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - svg.left;
    const y = e.clientY - svg.top;

    setNodes(prevNodes => prevNodes.map(n => {
      if (n.id === draggedNodeRef.current.id) {
        return { ...n, x, y, vx: 0, vy: 0 };
      }
      return n;
    }));
  };

  const handleMouseUp = () => {
    draggedNodeRef.current = null;
  };

  if (loadingGraph) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
        <p className="text-dark-muted font-medium">Extracting comorbidity vectors and building force-directed network...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4 text-center">
        <AlertTriangle size={48} className="text-red-500" />
        <h3 className="text-lg font-bold text-dark-text">Failed to Build Network</h3>
        <p className="text-dark-muted max-w-md">{error}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      {/* Simulation Graph Canvas */}
      <div className="glass-panel p-6 rounded-2xl lg:col-span-2 relative flex flex-col justify-between overflow-hidden min-h-[560px]">
        <div>
          <h4 className="font-bold text-xs text-dark-muted uppercase tracking-wider mb-1 flex items-center gap-2">
            <Layers size={16} className="text-indigo-400" />
            Comorbidity Network Force Simulation
          </h4>
          <p className="text-xs text-dark-muted leading-relaxed mb-4">
            Drag nodes to explore comorbidity clusters. Click node to review cohort analytics. Lines indicate Jaccard co-occurrence weight.
          </p>
        </div>

        {/* Physics Canvas SVG */}
        <div className="flex-1 bg-[#060A12] border border-dark-border/40 rounded-xl relative overflow-hidden">
          <svg 
            width="100%" 
            height="100%" 
            viewBox={`0 0 ${width} ${height}`}
            className="select-none cursor-grab active:cursor-grabbing"
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            {/* Draw Links */}
            {links.map((link, idx) => {
              const nodeMap = {};
              nodes.forEach(n => { nodeMap[n.id] = n; });
              const src = nodeMap[link.source];
              const tgt = nodeMap[link.target];
              if (!src || !tgt) return null;

              return (
                <line
                  key={`link-${idx}`}
                  x1={src.x}
                  y1={src.y}
                  x2={tgt.x}
                  y2={tgt.y}
                  stroke="#1F2937"
                  strokeWidth={Math.max(1, link.co_occurrence_weight * 8)}
                  strokeOpacity={0.7}
                />
              );
            })}

            {/* Draw Nodes */}
            {nodes.map((node) => {
              const isSelected = selectedNode && selectedNode.id === node.id;
              const catColor = CATEGORY_COLORS[node.disease_category] || '#9CA3AF';

              return (
                <g 
                  key={node.id} 
                  transform={`translate(${node.x}, ${node.y})`}
                  className="cursor-pointer"
                  onClick={() => setSelectedNode(node)}
                  onMouseDown={(e) => handleMouseDown(e, node)}
                >
                  <circle
                    r={isSelected ? 16 : 12}
                    fill={catColor}
                    stroke={isSelected ? '#FFFFFF' : '#1F2937'}
                    strokeWidth={isSelected ? 3 : 1.5}
                    className="transition-all duration-100 hover:scale-125"
                  />
                  <text
                    y={26}
                    textAnchor="middle"
                    fill={isSelected ? '#FFFFFF' : '#9CA3AF'}
                    fontSize={10}
                    fontWeight={isSelected ? 'bold' : 'normal'}
                    className="pointer-events-none select-none font-sans"
                  >
                    {node.id}
                  </text>
                </g>
              );
            })}
          </svg>
          
          {/* Draggable indicator widget overlay */}
          <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-dark-card/80 border border-dark-border/40 px-2 py-1 rounded text-[9px] text-dark-muted font-bold uppercase select-none pointer-events-none">
            <Move size={10} />
            Drag Nodes to Reposition
          </div>
        </div>
      </div>

      {/* Cohort Detail Box */}
      <div className="glass-panel p-6 rounded-2xl lg:col-span-1 min-h-[560px] flex flex-col justify-between">
        {selectedNode ? (
          <div className="space-y-6 flex-1 flex flex-col justify-between">
            {/* Title / Header */}
            <div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-2xl font-bold text-white tracking-tight">{selectedNode.id}</h3>
                  <span className="text-xs text-indigo-400 font-bold uppercase tracking-wider block mt-0.5">{selectedNode.disease_category} Category</span>
                </div>
                <span className="px-2.5 py-0.5 bg-indigo-500/10 text-indigo-400 rounded-full border border-indigo-500/20 font-bold text-[10px]">
                  Risk {selectedNode.base_risk_score}
                </span>
              </div>
              
              <div className="p-3 bg-dark-bg/60 border border-dark-border/40 rounded-xl mb-4">
                <span className="text-[10px] text-dark-muted font-bold block uppercase mb-0.5">Clinical Name</span>
                <p className="text-sm font-semibold text-white">{selectedNode.description}</p>
              </div>

              <div className="p-3 bg-dark-bg/60 border border-dark-border/40 rounded-xl">
                <span className="text-[10px] text-dark-muted font-bold block uppercase mb-0.5">Prevalence</span>
                <p className="text-sm font-semibold text-white">{(selectedNode.prevalence * 100).toFixed(2)}% of population</p>
              </div>
            </div>

            {/* Cohort overlap stats (dynamic from API) */}
            <div className="flex-1 mt-6 border-t border-dark-border pt-4">
              <h4 className="font-bold text-xs text-dark-muted uppercase tracking-wider mb-4">Comorbidity overlap details</h4>
              
              {loadingCohort || !nodeCohortInfo ? (
                <div className="flex flex-col items-center justify-center py-10 gap-2">
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-indigo-500"></div>
                  <span className="text-[10px] text-dark-muted">Re-indexing overlaps...</span>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-dark-bg/60 border border-dark-border/40 rounded-xl">
                      <span className="text-[9px] text-dark-muted font-bold uppercase block mb-0.5">Cohort count</span>
                      <p className="text-lg font-extrabold text-white">{nodeCohortInfo.member_count}</p>
                    </div>
                    
                    <div className="p-3 bg-dark-bg/60 border border-dark-border/40 rounded-xl">
                      <span className="text-[9px] text-dark-muted font-bold uppercase block mb-0.5">Cohort avg risk</span>
                      <p className="text-lg font-extrabold text-indigo-400">{nodeCohortInfo.avg_risk_score}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <span className="text-[10px] text-dark-muted font-bold block uppercase">Top Associated Comorbidities</span>
                    <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                      {nodeCohortInfo.comorbidities?.slice(0, 4).map((c) => (
                        <div key={c.code} className="flex items-center justify-between text-xs p-2 bg-dark-bg/40 border border-dark-border/20 rounded-lg">
                          <span className="font-semibold text-dark-text">{c.code} - {c.description.substring(0, 18)}...</span>
                          <span className="font-bold text-indigo-400">{c.percentage}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Drilldown button */}
            <div className="pt-4 border-t border-dark-border">
              <button 
                onClick={() => {
                  onDiseaseSelect(selectedNode.id);
                  navigate('/disease-drilldown');
                }}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition shadow-lg shadow-indigo-600/10"
              >
                Drill-Down Cohort Analysis
                <Sparkles size={16} />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-dark-muted">
            <Layers size={48} className="mb-4" />
            <p className="text-sm font-semibold">Select a disease node in the comorbidity network to review detailed comorbidity correlations.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default KnowledgeGraphView;

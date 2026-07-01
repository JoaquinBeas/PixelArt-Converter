/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Upload, 
  FolderOpen, 
  Sparkles, 
  Sliders, 
  Download, 
  CheckSquare, 
  Square, 
  Trash2, 
  Monitor, 
  Check, 
  HelpCircle, 
  Info, 
  RotateCcw, 
  Maximize2, 
  Layers, 
  Eye, 
  X, 
  FileDown, 
  FileCheck,
  ChevronRight,
  Cpu,
  Laptop,
  Image as ImageIcon,
  Palette,
  Sun,
  Dribbble,
  Contrast,
  FolderSync
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import JSZip from 'jszip';
import { processImageToPixelArt, PixelateSettings } from './utils/pixelator';

interface UploadedImage {
  id: string;
  name: string;
  originalUrl: string;
  pixelatedUrl: string;
  originalWidth: number;
  originalHeight: number;
  selected: boolean;
  file: File;
}

const DEFAULT_SETTINGS: PixelateSettings = {
  pixelSize: 8,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  paletteMode: 'original',
  ditherStrength: 20,
  filterMode: 'none',
  filterIntensity: 100,
};

export default function App() {
  // State
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [settings, setSettings] = useState<PixelateSettings>(DEFAULT_SETTINGS);
  
  // App view & helper states
  const [comparisonMode, setComparisonMode] = useState<'split' | 'side-by-side' | 'pixelated'>('split');
  const [comparisonPercent, setComparisonPercent] = useState<number>(50);
  const [isDraggingSlider, setIsDraggingSlider] = useState<boolean>(false);
  const [isProcessingActive, setIsProcessingActive] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<string | null>(null);
  const [showExeGuide, setShowExeGuide] = useState<boolean>(false);
  const [activePixelatedUrl, setActivePixelatedUrl] = useState<string>('');
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

  // Virtual OS States
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [isClosed, setIsClosed] = useState<boolean>(false);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);
  const [selectedDesktopIcon, setSelectedDesktopIcon] = useState<string>('');
  const [showStatsDialog, setShowStatsDialog] = useState<boolean>(false);
  const [showTrashDialog, setShowTrashDialog] = useState<boolean>(false);
  const [isBooting, setIsBooting] = useState<boolean>(false);
  const [bootProgress, setBootProgress] = useState<number>(0);

  const handleReopenApp = () => {
    setIsBooting(true);
    setBootProgress(0);
    const interval = setInterval(() => {
      setBootProgress(p => {
        if (p >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setIsBooting(false);
            setIsClosed(false);
            setIsMinimized(false);
          }, 500);
          return 100;
        }
        return Math.min(100, p + Math.floor(Math.random() * 15) + 12);
      });
    }, 120);
  };

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sliderContainerRef = useRef<HTMLDivElement>(null);
  const imageCache = useRef<Map<string, HTMLImageElement>>(new Map());

  const activeImage = images.find(img => img.id === activeId);

  // Add loaded images to the array
  const addFiles = (files: FileList | File[]) => {
    const fileList = Array.from(files);
    const validImageFiles = fileList.filter(file => file.type.startsWith('image/'));

    if (validImageFiles.length === 0) return;

    validImageFiles.forEach(file => {
      const originalUrl = URL.createObjectURL(file);
      const id = 'img_' + Math.random().toString(36).substring(2, 9);
      
      const img = new Image();
      img.src = originalUrl;
      img.onload = () => {
        const uploadedImg: UploadedImage = {
          id,
          name: file.name.split('.')[0], // strip extension
          originalUrl,
          pixelatedUrl: originalUrl, // initial state
          originalWidth: img.naturalWidth,
          originalHeight: img.naturalHeight,
          selected: true,
          file
        };

        // Cache the preloaded HTMLImageElement
        imageCache.current.set(id, img);

        setImages(prev => {
          const updated = [...prev, uploadedImg];
          if (prev.length === 0) {
            setActiveId(id);
          }
          return updated;
        });
      };
      img.onerror = () => {
        console.error("Failed to load image: ", file.name);
      };
    });
  };

  // Generate a procedural retro synthwave demo image so the user can test immediately
  const handleLoadDemo = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Beautiful retro sunset background
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 400);
    skyGrad.addColorStop(0, '#0a051b'); // Deep cosmic black
    skyGrad.addColorStop(0.5, '#2e113d'); // Purple glow
    skyGrad.addColorStop(1, '#8c1c50'); // Magenta horizon
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 800, 600);

    // Glowing Neon Grid floor
    ctx.fillStyle = '#05020c';
    ctx.fillRect(0, 300, 800, 300);

    // Mountains
    ctx.fillStyle = '#1c082b';
    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.lineTo(180, 160);
    ctx.lineTo(300, 240);
    ctx.lineTo(450, 120);
    ctx.lineTo(600, 250);
    ctx.lineTo(700, 190);
    ctx.lineTo(800, 300);
    ctx.closePath();
    ctx.fill();

    // Mountain accent shading
    ctx.fillStyle = '#260a3a';
    ctx.beginPath();
    ctx.moveTo(450, 120);
    ctx.lineTo(450, 300);
    ctx.lineTo(600, 300);
    ctx.lineTo(600, 250);
    ctx.closePath();
    ctx.fill();

    // Retro Neon Sun
    const sunGrad = ctx.createLinearGradient(0, 140, 0, 340);
    sunGrad.addColorStop(0, '#fdec3a'); // Vibrant yellow
    sunGrad.addColorStop(1, '#ff0055'); // Hot pink sun base
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(400, 280, 110, 0, Math.PI * 2);
    ctx.fill();

    // Sun horizontal laser cutouts
    ctx.fillStyle = '#8c1c50';
    for (let y = 200; y < 290; y += 12) {
      const thickness = (y - 190) / 7;
      ctx.fillRect(280, y, 240, thickness);
    }

    // Grid Floor
    ctx.strokeStyle = '#ff0077';
    ctx.lineWidth = 2;
    for (let y = 300; y < 600; y += 18) {
      const normalizedY = (y - 300) / 300;
      const actualY = 300 + Math.pow(normalizedY, 1.8) * 300;
      ctx.beginPath();
      ctx.moveTo(0, actualY);
      ctx.lineTo(800, actualY);
      ctx.stroke();
    }
    // Perspective lines
    for (let x = -400; x <= 1200; x += 100) {
      ctx.beginPath();
      ctx.moveTo(400, 300);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'demo_synthwave.png', { type: 'image/png' });
        addFiles([file]);
      }
    }, 'image/png');
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = () => {
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files) {
      addFiles(e.dataTransfer.files);
    }
  };

  // Process selected active image when settings or activeId changes
  useEffect(() => {
    if (!activeId) {
      setActivePixelatedUrl('');
      return;
    }

    const activeImgElement = imageCache.current.get(activeId);
    if (!activeImgElement) return;

    let isCurrent = true;
    setIsProcessingActive(true);

    const timer = setTimeout(() => {
      processImageToPixelArt(activeImgElement, settings)
        .then(url => {
          if (isCurrent) {
            setActivePixelatedUrl(url);
            setIsProcessingActive(false);

            // Update local URL inside main images array as well so thumbnails can show it
            setImages(prev => prev.map(img => {
              if (img.id === activeId) {
                return { ...img, pixelatedUrl: url };
              }
              return img;
            }));
          }
        })
        .catch(err => {
          console.error("Error processing pixel art: ", err);
          if (isCurrent) setIsProcessingActive(false);
        });
    }, 40); // slight debounce for buttery smooth slider dragging

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [activeId, settings]);

  // Handle comparison slider mouse moves
  const handleSliderMove = (clientX: number) => {
    if (!sliderContainerRef.current) return;
    const rect = sliderContainerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percent = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setComparisonPercent(percent);
  };

  // Mouse drag handlers for comparison slider
  const handleMouseDown = () => setIsDraggingSlider(true);

  // Global window listeners for drag handle so it tracks outside bounds cleanly
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingSlider) return;
      handleSliderMove(e.clientX);
    };

    const handleMouseUp = () => {
      setIsDraggingSlider(false);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDraggingSlider || e.touches.length === 0) return;
      handleSliderMove(e.touches[0].clientX);
    };

    if (isDraggingSlider) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleTouchMove);
      window.addEventListener('touchend', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDraggingSlider]);

  // Bulk / Selection Helpers
  const toggleSelectImage = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent setting it as active preview
    setImages(prev => prev.map(img => {
      if (img.id === id) {
        return { ...img, selected: !img.selected };
      }
      return img;
    }));
  };

  const handleSelectAll = () => {
    setImages(prev => prev.map(img => ({ ...img, selected: true })));
  };

  const handleDeselectAll = () => {
    setImages(prev => prev.map(img => ({ ...img, selected: false })));
  };

  const handleDeleteImage = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    imageCache.current.delete(id);
    setImages(prev => {
      const filtered = prev.filter(img => img.id !== id);
      if (activeId === id) {
        if (filtered.length > 0) {
          setActiveId(filtered[0].id);
        } else {
          setActiveId('');
        }
      }
      return filtered;
    });
  };

  const handleResetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  // Export process
  const handleExport = async () => {
    const selectedImages = images.filter(img => img.selected);
    if (selectedImages.length === 0) return;

    setExportProgress("Procesando imágenes...");

    try {
      // If only 1 image is selected, download directly as a PNG
      if (selectedImages.length === 1) {
        const targetImg = selectedImages[0];
        const imgElement = imageCache.current.get(targetImg.id);
        if (!imgElement) throw new Error("Image missing from cache.");

        setExportProgress("Renderizando pixel art...");
        const resultUrl = await processImageToPixelArt(imgElement, settings);
        
        const link = document.createElement('a');
        link.href = resultUrl;
        link.download = `${targetImg.name}_pixelart.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        setExportProgress(null);
        return;
      }

      // If multiple, build ZIP
      setExportProgress("Generando archivo comprimido ZIP...");
      const zip = new JSZip();

      for (let index = 0; index < selectedImages.length; index++) {
        const targetImg = selectedImages[index];
        setExportProgress(`Procesando: ${targetImg.name} (${index + 1}/${selectedImages.length})...`);
        
        const imgElement = imageCache.current.get(targetImg.id);
        if (!imgElement) continue;

        const dataUrl = await processImageToPixelArt(imgElement, settings);
        // strip prefix to get base64 bytes
        const base64Data = dataUrl.replace(/^data:image\/(png|jpg);base64,/, "");
        
        zip.file(`${targetImg.name}_pixelart.png`, base64Data, { base64: true });
      }

      setExportProgress("Comprimiendo carpeta...");
      const content = await zip.generateAsync({ type: "blob" });
      
      const zipUrl = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = zipUrl;
      link.download = "pixelart_batch_export.zip";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setExportProgress(null);
    } catch (err) {
      console.error(err);
      setExportProgress("Error al exportar. Reintente.");
      setTimeout(() => setExportProgress(null), 3000);
    }
  };

  if (isBooting) {
    return (
      <div className="h-screen w-screen bg-black text-slate-300 font-sans flex flex-col relative overflow-hidden select-none items-center justify-center">
        {/* Retro style terminal loader */}
        <div className="max-w-md w-full p-6 font-mono text-xs text-indigo-400 space-y-4">
          <div className="flex justify-between border-b border-indigo-500/20 pb-2">
            <span>PX-BIOS v4.1.2</span>
            <span>2026-07-01</span>
          </div>
          <div className="space-y-1 text-[11px]">
            <p className="text-white font-bold">&gt; INICIALIZANDO PX-OS RUNTIME...</p>
            <p>CORE_VM_CHECK: OK</p>
            <p>GPU_ENGINE_MOUNT: OK (WEBGL 2D CANVAS)</p>
            <p>ALLOCATING MEMORY: 512MB RAM SANDBOX</p>
            <p>VERIFYING CACHED IMAGE BUFFER... {images.length} ARCHIVOS ENCONTRADOS</p>
            <p>LAUNCHING PIXELMORPH STUDIO ENGINE...</p>
          </div>
          <div className="space-y-1.5 pt-2">
            <div className="flex justify-between font-bold text-white text-[10px]">
              <span>CARGANDO SISTEMA OPERATIVO</span>
              <span>{bootProgress}%</span>
            </div>
            <div className="w-full bg-[#111114] border border-white/10 h-2.5 rounded overflow-hidden p-0.5">
              <div 
                className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 h-full rounded transition-all duration-100" 
                style={{ width: `${bootProgress}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isClosed) {
    return (
      <div className="h-screen w-screen bg-[#06060a] bg-gradient-to-br from-[#020205] via-[#090514] to-[#120524] text-slate-300 font-sans flex flex-col relative overflow-hidden select-none">
        {/* Ambient Grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
        
        {/* Desktop Wallpaper Art - neon purple planet or sun */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-pink-500/5 rounded-full blur-[100px] pointer-events-none" />

        {/* Desktop Header / OS Status Bar */}
        <div className="h-8 bg-black/40 backdrop-blur border-b border-white/5 flex items-center justify-between px-4 text-[10px] font-mono tracking-wider text-slate-400 z-10">
          <div className="flex items-center gap-4">
            <span className="text-white font-bold">PX-OS v1.0.0</span>
            <span>Archivo</span>
            <span>Sistema</span>
            <span>Ayuda</span>
          </div>
          <div className="flex items-center gap-4">
            <span>RAM: 14.2 GB / 16.0 GB</span>
            <span className="text-indigo-400 font-semibold">{new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>

        {/* Desktop Icons Container */}
        <div className="flex-1 p-8 grid grid-flow-row auto-rows-max grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-8 content-start z-10">
          
          {/* Launcher Icon for PixelMorph */}
          <div 
            onDoubleClick={() => handleReopenApp()}
            onClick={() => setSelectedDesktopIcon('pixelmorph')}
            className={`flex flex-col items-center gap-1.5 p-2 rounded-lg cursor-pointer transition-all border group text-center w-20 ${
              selectedDesktopIcon === 'pixelmorph' 
                ? 'bg-indigo-600/20 border-indigo-500/50' 
                : 'border-transparent hover:bg-white/5'
            }`}
          >
            <div className="w-12 h-12 bg-gradient-to-tr from-indigo-600 to-pink-600 rounded-xl flex items-center justify-center text-white font-black text-xs border border-white/20 shadow-lg group-hover:scale-105 transition-transform duration-200">
              PX
            </div>
            <span className="text-[10px] font-medium text-slate-200 font-sans leading-tight shadow-sm">
              PixelMorph Studio
            </span>
            <span className="text-[7px] text-indigo-400 opacity-60 group-hover:opacity-100 font-mono transition-opacity uppercase font-bold mt-0.5">
              Doble Clic
            </span>
          </div>

          {/* System Stats Icon */}
          <div 
            onClick={() => {
              setSelectedDesktopIcon('stats');
              setShowStatsDialog(true);
            }}
            className={`flex flex-col items-center gap-1.5 p-2 rounded-lg cursor-pointer transition-all border group text-center w-20 ${
              selectedDesktopIcon === 'stats' 
                ? 'bg-emerald-600/20 border-emerald-500/50' 
                : 'border-transparent hover:bg-white/5'
            }`}
          >
            <div className="w-12 h-12 bg-[#1a1a1e] border border-white/10 rounded-xl flex items-center justify-center text-emerald-400 shadow-lg group-hover:scale-105 transition-transform duration-200">
              <Cpu className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-medium text-slate-200 font-sans leading-tight">
              Monitor
            </span>
          </div>

          {/* Trash Icon */}
          <div 
            onClick={() => {
              setSelectedDesktopIcon('trash');
              if (images.length > 0) {
                setShowTrashDialog(true);
              }
            }}
            className={`flex flex-col items-center gap-1.5 p-2 rounded-lg cursor-pointer transition-all border group text-center w-20 ${
              selectedDesktopIcon === 'trash' 
                ? 'bg-rose-600/20 border-rose-500/50' 
                : 'border-transparent hover:bg-white/5'
            }`}
          >
            <div className="w-12 h-12 bg-[#1a1a1e] border border-white/10 rounded-xl flex items-center justify-center text-slate-400 shadow-lg group-hover:scale-105 transition-transform duration-200">
              <Trash2 className="w-6 h-6 group-hover:text-rose-400 transition-colors" />
            </div>
            <span className="text-[10px] font-medium text-slate-200 font-sans leading-tight">
              Papelera
            </span>
          </div>

        </div>

        {/* DIALOGS FOR DESKTOP */}
        <AnimatePresence>
          {showStatsDialog && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-[#1a1a1e] border border-white/10 rounded-xl p-5 max-w-sm w-full shadow-2xl relative"
              >
                <button 
                  onClick={() => setShowStatsDialog(false)}
                  className="absolute top-3 right-3 text-slate-400 hover:text-white bg-white/5 p-1 rounded transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                <h4 className="text-xs font-bold text-emerald-400 font-mono tracking-wider flex items-center gap-1.5 mb-3 uppercase">
                  <Cpu className="w-4 h-4" />
                  Monitor del Sistema PX-OS
                </h4>
                <div className="space-y-2 text-[10px] font-mono text-slate-400 bg-black/30 p-3 rounded-lg border border-white/5">
                  <p className="flex justify-between"><span>PROCESADOR:</span> <span className="text-white">Web Assembly Virtual VM</span></p>
                  <p className="flex justify-between"><span>MOTOR GRÁFICO:</span> <span className="text-indigo-400">WebGL / GPU Canvas 2D</span></p>
                  <p className="flex justify-between"><span>ASIGNACIÓN RAM:</span> <span className="text-white">512MB Sandbox</span></p>
                  <p className="flex justify-between"><span>COLA DE IMÁGENES:</span> <span className="text-white">{images.length} archivos en caché</span></p>
                  <p className="flex justify-between"><span>ESTADO:</span> <span className="text-emerald-400 font-bold animate-pulse">OPTIMIZADO</span></p>
                </div>
                <button 
                  onClick={() => setShowStatsDialog(false)}
                  className="mt-4 w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] rounded transition-colors"
                >
                  CERRAR MONITOR
                </button>
              </motion.div>
            </div>
          )}

          {showTrashDialog && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-[#1a1a1e] border border-white/10 rounded-xl p-5 max-w-sm w-full shadow-2xl relative"
              >
                <button 
                  onClick={() => setShowTrashDialog(false)}
                  className="absolute top-3 right-3 text-slate-400 hover:text-white bg-white/5 p-1 rounded transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                <h4 className="text-xs font-bold text-rose-400 font-mono tracking-wider flex items-center gap-1.5 mb-2 uppercase">
                  <Trash2 className="w-4 h-4" />
                  Papelera de Reciclaje
                </h4>
                <p className="text-[11px] text-slate-400 mb-4 leading-relaxed">
                  Hay <strong className="text-white">{images.length} imágenes</strong> guardadas en la cola de procesamiento. ¿Deseas vaciar la papelera y eliminarlas permanentemente?
                </p>
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      setImages([]);
                      setActiveId('');
                      setActivePixelatedUrl('');
                      imageCache.current.clear();
                      setShowTrashDialog(false);
                    }}
                    className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] rounded transition-colors"
                  >
                    VACIAR PAPELERA
                  </button>
                  <button 
                    onClick={() => setShowTrashDialog(false)}
                    className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-slate-300 text-[10px] rounded transition-colors"
                  >
                    MANTENER ARCHIVOS
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Start button/dock bar */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-md px-6 py-2 rounded-full border border-white/10 flex items-center gap-6 shadow-2xl z-10">
          <button 
            onClick={() => handleReopenApp()}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer shadow-lg shadow-indigo-600/30"
          >
            <span>▶</span>
            <span>Iniciar PixelMorph Studio</span>
          </button>
        </div>
      </div>
    );
  }

  if (isMinimized) {
    return (
      <div className="h-screen w-screen bg-[#06060a] bg-gradient-to-br from-[#020205] via-[#090514] to-[#120524] text-slate-300 font-sans flex flex-col relative overflow-hidden select-none items-center justify-center">
        {/* Ambient Grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
        
        {/* Animated scale back hint */}
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center p-8 bg-[#1a1a1e] border border-white/10 rounded-2xl max-w-md shadow-2xl relative"
        >
          <div className="w-14 h-14 bg-indigo-500/10 rounded-2xl flex items-center justify-center border border-indigo-500/20 mx-auto mb-4 text-indigo-400">
            <Monitor className="w-7 h-7 animate-pulse" />
          </div>
          <h3 className="text-sm font-bold text-white mb-1.5 font-display">Aplicación Minimizada</h3>
          <p className="text-xs text-slate-400 mb-5 leading-relaxed">
            PixelMorph Studio está minimizado en segundo plano para ahorrar recursos. Puedes restaurar la interfaz en cualquier momento.
          </p>
          <button 
            onClick={() => setIsMinimized(false)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-lg transition-colors cursor-pointer w-full flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>RESTAURAR APLICACIÓN</span>
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-[#0c0c0e] text-slate-300 font-sans flex flex-col overflow-hidden select-none">
      {/* Hidden persistent input for file uploads */}
      <input 
        type="file" 
        ref={fileInputRef}
        onChange={(e) => {
          if (e.target.files) {
            addFiles(e.target.files);
            e.target.value = ''; // Reset so the same file can be uploaded again
          }
        }}
        multiple
        accept="image/*"
        className="hidden"
      />
      
      {/* Windows Header / Desktop Titlebar styled perfectly like Bento Grid Design */}
      <header className="h-10 bg-[#1a1a1e] border-b border-white/10 flex items-center justify-between px-4 shrink-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 bg-indigo-500 rounded flex items-center justify-center text-[10px] text-white font-bold font-display">PX</div>
          <span className="text-xs font-semibold tracking-tight font-display text-white">PIXELMORPH STUDIO v1.4.2</span>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex gap-1.5">
            {/* Esconder (Minimizar) */}
            <button 
              onClick={() => setIsMinimized(true)}
              className="w-3.5 h-3.5 rounded-full bg-amber-500/20 hover:bg-amber-500/95 border border-amber-500/45 flex items-center justify-center text-[7px] text-transparent hover:text-amber-950 font-extrabold transition-all cursor-pointer"
              title="Esconder (Minimizar)"
            >
              —
            </button>
            {/* Maximizar/Restaurar */}
            <button 
              onClick={() => setIsMaximized(!isMaximized)}
              className={`w-3.5 h-3.5 rounded-full ${isMaximized ? 'bg-emerald-500/80 border-emerald-400 text-emerald-950' : 'bg-emerald-500/20 hover:bg-emerald-500/95 border border-emerald-500/45 text-transparent hover:text-emerald-950'} flex items-center justify-center text-[7px] font-extrabold transition-all cursor-pointer`}
              title={isMaximized ? "Restaurar tamaño original" : "Maximizar área de trabajo"}
            >
              {isMaximized ? '⧉' : '⛶'}
            </button>
            {/* Cerrar */}
            <button 
              onClick={() => setShowExitConfirm(true)}
              className="w-3.5 h-3.5 rounded-full bg-red-500/20 hover:bg-red-500/95 border border-red-500/45 flex items-center justify-center text-[7px] text-transparent hover:text-red-950 font-extrabold transition-all cursor-pointer"
              title="Cerrar aplicación"
            >
              ✕
            </button>
          </div>
        </div>
      </header>

      {/* WINDOW COMPILATION GUIDE ACCORDION / DIALOG OVERLAY */}
      <AnimatePresence>
        {showExeGuide && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-[#1a1a1e] border border-white/10 rounded-2xl p-6 max-w-2xl w-full text-slate-300 shadow-2xl relative"
            >
              <button 
                onClick={() => setShowExeGuide(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 p-1 rounded-lg transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2 font-display">
                <Laptop className="w-6 h-6 text-indigo-400" />
                Convertir en Aplicación de Escritorio (.exe)
              </h3>
              <p className="text-slate-400 text-xs leading-relaxed mb-4">
                Esta aplicación está estructurada con tecnologías web de alto rendimiento optimizadas para empaquetarse de forma nativa en un instalador de Windows utilizando <strong>Tauri</strong> o <strong>Electron</strong>.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                <div className="bg-[#111114] p-3 rounded-lg border border-white/5">
                  <span className="text-indigo-400 font-bold text-xs block font-mono">Tauri (Recomendado)</span>
                  <p className="text-slate-400 text-[11px] mt-1 leading-normal">
                    Produce un ejecutable ultraligero de menos de 4MB que consume apenas 15MB de memoria RAM y aprovecha el Webview nativo de Windows.
                  </p>
                </div>
                <div className="bg-[#111114] p-3 rounded-lg border border-white/5">
                  <span className="text-slate-400 font-bold text-xs block font-mono">Electron (Alternativo)</span>
                  <p className="text-slate-400 text-[11px] mt-1 leading-normal">
                    Empaqueta todo el motor Chromium. Ejecución idéntica pero tamaño final de ~80MB debido al empaquetado del motor completo.
                  </p>
                </div>
              </div>

              <div className="bg-[#0c0c0e] p-4 rounded-xl border border-white/5 font-mono text-xs">
                <h4 className="text-indigo-400 font-semibold mb-2 flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-emerald-400" /> Guía de compilación rápida:
                </h4>
                <ol className="list-decimal list-inside space-y-2 text-slate-300 text-[11px]">
                  <li>
                    Instala la CLI de Tauri en este proyecto:
                    <div className="bg-[#1a1a1e] px-2.5 py-1.5 mt-1 rounded text-indigo-300 font-semibold select-all">
                      npm install -D @tauri-apps/cli
                    </div>
                  </li>
                  <li>
                    Inicializa el asistente interactivo:
                    <div className="bg-[#1a1a1e] px-2.5 py-1.5 mt-1 rounded text-indigo-300 font-semibold select-all">
                      npx tauri init
                    </div>
                  </li>
                  <li>
                    Compila tu instalador .exe de Windows de forma nativa:
                    <div className="bg-[#1a1a1e] px-2.5 py-1.5 mt-1 rounded text-indigo-300 font-semibold select-all">
                      npm run tauri build
                    </div>
                  </li>
                </ol>
              </div>

              <div className="mt-5 flex justify-end">
                <button 
                  onClick={() => setShowExeGuide(false)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MAIN BENTO GRID LAYOUT */}
      <main className="flex-1 p-4 grid grid-cols-1 md:grid-cols-12 md:grid-rows-6 gap-3 overflow-hidden min-h-0">
        
        {/* BENTO 1: MAIN PREVIEW AREA */}
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`col-span-1 ${
            isMaximized 
              ? 'md:col-span-12 md:row-span-6' 
              : 'md:col-span-9 md:row-span-4'
          } bg-[#111114] border rounded-xl flex flex-col items-center justify-center relative overflow-hidden group transition-all ${
            images.length === 0 
              ? isDraggingFile
                ? 'border-indigo-500 bg-indigo-500/5 shadow-[0_0_24px_rgba(99,102,241,0.1)]'
                : 'border-white/5 hover:border-white/10'
              : 'border-white/5'
          }`}
          id="main-preview-bento"
        >
          {isMaximized && images.length > 0 && (
            <button 
              onClick={() => setIsMaximized(false)}
              className="absolute top-4 right-4 bg-indigo-600/95 hover:bg-indigo-500 backdrop-blur text-white text-[10px] font-bold px-3 py-1.5 rounded-lg shadow-lg border border-indigo-400/20 transition-all flex items-center gap-1.5 z-10 cursor-pointer"
              title="Restaurar tamaño original"
            >
              <Maximize2 className="w-3 h-3 rotate-180" />
              <span>RESTAURAR VISTA</span>
            </button>
          )}
          {images.length === 0 ? (
            /* EMPTY DRAG DROP PREVIEW CONTAINER */
            <div className="flex flex-col items-center p-8 text-center max-w-lg">
              
              <div className="w-16 h-16 rounded-2xl bg-[#1a1a1e] border border-white/10 flex items-center justify-center mb-4 text-slate-300 shadow-xl group-hover:scale-105 transition-transform duration-300">
                <Upload className="w-8 h-8 text-indigo-400" />
              </div>

              <h2 className="text-lg font-semibold text-white mb-1.5 font-display">
                Arrastra tus imágenes aquí
              </h2>
              <p className="text-slate-400 text-xs leading-relaxed mb-6">
                Puedes procesar múltiples imágenes simultáneamente de forma local y privada en tu GPU.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-indigo-600/20 cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4" />
                  Examinar Archivos
                </button>

                <button 
                  onClick={handleLoadDemo}
                  className="bg-[#1a1a1e] hover:bg-[#25252b] text-slate-200 border border-white/10 px-5 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
                  Cargar Demo Retro
                </button>
              </div>
            </div>
          ) : (
            /* IMAGE LOADED VIEW WITH CONTROLS */
            <>
              {/* Top info badge bar */}
              <div className="absolute top-4 left-4 bg-black/60 backdrop-blur px-3 py-1.5 rounded-full border border-white/10 text-[10px] flex gap-3 z-20 font-mono items-center">
                <span className="text-indigo-400 font-bold uppercase">PREV: {comparisonMode.toUpperCase()}</span>
                <span className="text-slate-600">|</span>
                <span className="text-slate-300 uppercase truncate max-w-[120px] md:max-w-xs">{activeImage?.name}</span>
                <span className="text-slate-600">|</span>
                <span>{activeImage?.originalWidth}x{activeImage?.originalHeight} ORIG</span>
              </div>

              {/* View Modes Selector (Top Right inside frame) */}
              <div className="absolute top-4 right-4 bg-black/60 backdrop-blur p-1 rounded-lg border border-white/10 flex gap-1 z-20 font-mono text-[10px]">
                <button 
                  onClick={() => setComparisonMode('split')}
                  className={`px-2 py-1 rounded transition-all ${
                    comparisonMode === 'split' 
                      ? 'bg-indigo-600 text-white' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Comparación dividida deslizable"
                >
                  <Layers className="w-3 h-3 inline mr-1" />
                  <span>Dividido</span>
                </button>
                <button 
                  onClick={() => setComparisonMode('side-by-side')}
                  className={`px-2 py-1 rounded transition-all ${
                    comparisonMode === 'side-by-side' 
                      ? 'bg-indigo-600 text-white' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Original y Pixelado lado a lado"
                >
                  <Monitor className="w-3 h-3 inline mr-1" />
                  <span>Lado a Lado</span>
                </button>
                <button 
                  onClick={() => setComparisonMode('pixelated')}
                  className={`px-2 py-1 rounded transition-all ${
                    comparisonMode === 'pixelated' 
                      ? 'bg-indigo-600 text-white' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Solo resultado pixelart final"
                >
                  <Eye className="w-3 h-3 inline mr-1" />
                  <span>Resultado</span>
                </button>
              </div>

              {/* Processing Active Loading Overlay */}
              {isProcessingActive && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center z-20">
                  <div className="bg-[#1a1a1e]/95 border border-white/10 px-4 py-2.5 rounded-lg flex items-center gap-3 shadow-2xl font-mono text-[10px]">
                    <span className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-slate-300 tracking-wider">RENDERIZANDO...</span>
                  </div>
                </div>
              )}

              {/* CENTRAL RENDERING CANVAS */}
              <div className="w-full h-full p-10 flex items-center justify-center">
                {activeImage && (
                  <div className="w-full h-full max-h-[380px] flex items-center justify-center relative">
                    
                    {/* A. SPLIT MODE */}
                    {comparisonMode === 'split' && (
                      <div 
                        ref={sliderContainerRef}
                        className="relative w-full h-full flex items-center justify-center select-none overflow-hidden"
                      >
                        <div className="relative max-w-full max-h-full aspect-auto flex items-center justify-center">
                          {/* Pixelated underneath */}
                          <img 
                            src={activePixelatedUrl || activeImage.originalUrl} 
                            alt="Pixelart" 
                            className="max-w-full max-h-[360px] object-contain rounded border border-white/5 shadow-2xl pointer-events-none"
                            referrerPolicy="no-referrer"
                            style={{ imageRendering: 'pixelated' }}
                          />

                          {/* Original overlay on top */}
                          <div 
                            className="absolute inset-0 overflow-hidden pointer-events-none"
                            style={{ width: `${comparisonPercent}%` }}
                          >
                            <img 
                              src={activeImage.originalUrl} 
                              alt="Original" 
                              className="absolute top-0 left-0 w-full h-full object-contain max-h-[360px] pointer-events-none rounded origin-top-left"
                              referrerPolicy="no-referrer"
                              style={{ 
                                width: sliderContainerRef.current?.querySelector('img')?.clientWidth || '100%',
                                height: sliderContainerRef.current?.querySelector('img')?.clientHeight || '100%',
                              }}
                            />
                          </div>

                          {/* Split Handle line */}
                          <div 
                            className="absolute top-0 bottom-0 w-[2px] bg-indigo-500 cursor-ew-resize flex items-center justify-center shadow-[0_0_8px_rgba(99,102,241,0.5)]"
                            style={{ left: `${comparisonPercent}%` }}
                            onMouseDown={handleMouseDown}
                            onTouchStart={handleMouseDown}
                          >
                            <div className="w-7 h-7 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center text-xs shadow-lg border border-indigo-400/30 cursor-ew-resize font-mono shrink-0 select-none">
                              ↔
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* B. SIDE BY SIDE */}
                    {comparisonMode === 'side-by-side' && (
                      <div className="w-full h-full grid grid-cols-2 gap-4 items-center">
                        <div className="flex flex-col items-center justify-center h-full relative">
                          <img 
                            src={activeImage.originalUrl} 
                            alt="Original" 
                            className="max-w-full max-h-[300px] object-contain rounded border border-white/5 shadow-lg pointer-events-none"
                            referrerPolicy="no-referrer"
                          />
                          <span className="absolute bottom-[-16px] text-[9px] font-mono text-slate-500">
                            ORIGINAL ({activeImage.originalWidth}×{activeImage.originalHeight})
                          </span>
                        </div>
                        <div className="flex flex-col items-center justify-center h-full relative">
                          <img 
                            src={activePixelatedUrl || activeImage.originalUrl} 
                            alt="Pixelart output" 
                            className="max-w-full max-h-[300px] object-contain rounded border border-indigo-500/20 shadow-lg pointer-events-none"
                            referrerPolicy="no-referrer"
                            style={{ imageRendering: 'pixelated' }}
                          />
                          <span className="absolute bottom-[-16px] text-[9px] font-mono text-indigo-400 font-semibold">
                            PIXEL ({Math.floor(activeImage.originalWidth / settings.pixelSize)}×{Math.floor(activeImage.originalHeight / settings.pixelSize)})
                          </span>
                        </div>
                      </div>
                    )}

                    {/* C. ONLY RESULT */}
                    {comparisonMode === 'pixelated' && (
                      <div className="relative max-w-full max-h-full flex items-center justify-center">
                        <img 
                          src={activePixelatedUrl || activeImage.originalUrl} 
                          alt="Pixelart output" 
                          className="max-w-full max-h-[340px] object-contain rounded-lg border border-indigo-500/10 shadow-2xl pointer-events-none"
                          referrerPolicy="no-referrer"
                          style={{ imageRendering: 'pixelated' }}
                        />
                      </div>
                    )}

                  </div>
                )}
              </div>

              {/* Resolution / Palette badge overlay at bottom right */}
              <div className="absolute bottom-4 right-4 bg-indigo-600 px-3 py-1 rounded text-[10px] font-bold text-white shadow-lg font-mono">
                {settings.paletteMode.toUpperCase()} RENDER: {activeImage ? Math.floor(activeImage.originalWidth / settings.pixelSize) : 0} x {activeImage ? Math.floor(activeImage.originalHeight / settings.pixelSize) : 0}
              </div>
            </>
          )}
        </div>

        {/* BENTO 2: CONTROLS SIDEBAR (col-span-3, row-span-6) */}
        {!isMaximized && (
          <div className="col-span-1 md:col-span-3 md:row-span-6 bg-[#1a1a1e] border border-white/10 rounded-xl p-5 flex flex-col gap-5 overflow-y-auto">
          
          <div className="flex items-center justify-between pb-2 border-b border-white/5 shrink-0">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5 font-display">
              <Sliders className="w-3.5 h-3.5 text-indigo-400" />
              Parámetros
            </h3>
            {images.length > 0 && (
              <button 
                onClick={handleResetSettings}
                className="text-slate-500 hover:text-white flex items-center gap-1 text-[10px] font-mono hover:underline cursor-pointer"
                title="Restablecer controles"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {images.length === 0 ? (
            /* Empty sidebar placeholder */
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-slate-500 text-xs font-mono border border-dashed border-white/5 rounded-lg bg-black/10">
              <Sliders className="w-8 h-8 mb-2 opacity-20" />
              <span>Sube imágenes para ajustar filtros</span>
            </div>
          ) : (
            /* Parameters Controls Stack */
            <div className="flex-1 space-y-5">
              
              {/* PIXEL SIZE */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-slate-300 font-semibold uppercase tracking-wider">Tamaño Píxel</span>
                  <span className="text-indigo-400 font-bold bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">{settings.pixelSize}px</span>
                </div>
                <input 
                  type="range" 
                  min="2" 
                  max="64" 
                  step="1"
                  value={settings.pixelSize}
                  onChange={(e) => setSettings({ ...settings, pixelSize: parseInt(e.target.value) })}
                  className="w-full h-1 bg-[#0c0c0e] rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <div className="flex justify-between text-[8px] font-mono text-slate-500">
                  <span>Definido (2px)</span>
                  <span>Retro (64px)</span>
                </div>
              </div>

              {/* PALETTE BUTTONS - Bento Grid Palette design block */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono text-slate-300 font-semibold uppercase tracking-wider block">Paleta Retro</span>
                
                <div className="grid grid-cols-2 gap-1.5">
                  <button 
                    onClick={() => setSettings({ ...settings, paletteMode: 'original' })}
                    className={`h-7 rounded text-[9px] font-mono font-bold transition-all border ${
                      settings.paletteMode === 'original' 
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' 
                        : 'bg-[#2c2c34]/40 border-white/5 text-slate-400 hover:text-white hover:bg-[#2c2c34]/80'
                    }`}
                  >
                    ORIGINAL
                  </button>
                  <button 
                    onClick={() => setSettings({ ...settings, paletteMode: '8bit' })}
                    className={`h-7 rounded text-[9px] font-mono font-bold transition-all border ${
                      settings.paletteMode === '8bit' 
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' 
                        : 'bg-[#2c2c34]/40 border-white/5 text-slate-400 hover:text-white hover:bg-[#2c2c34]/80'
                    }`}
                  >
                    8-BIT
                  </button>
                  <button 
                    onClick={() => setSettings({ ...settings, paletteMode: 'pico8' })}
                    className={`h-7 rounded text-[9px] font-mono font-bold transition-all border ${
                      settings.paletteMode === 'pico8' 
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' 
                        : 'bg-[#2c2c34]/40 border-white/5 text-slate-400 hover:text-white hover:bg-[#2c2c34]/80'
                    }`}
                  >
                    PICO-8
                  </button>
                  <button 
                    onClick={() => setSettings({ ...settings, paletteMode: 'gameboy' })}
                    className={`h-7 rounded text-[9px] font-mono font-bold transition-all border ${
                      settings.paletteMode === 'gameboy' 
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' 
                        : 'bg-[#2c2c34]/40 border-white/5 text-slate-400 hover:text-white hover:bg-[#2c2c34]/80'
                    }`}
                  >
                    G-BOY
                  </button>
                  <button 
                    onClick={() => setSettings({ ...settings, paletteMode: 'cga' })}
                    className={`h-7 rounded text-[9px] font-mono font-bold transition-all border ${
                      settings.paletteMode === 'cga' 
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' 
                        : 'bg-[#2c2c34]/40 border-white/5 text-slate-400 hover:text-white hover:bg-[#2c2c34]/80'
                    }`}
                  >
                    CGA COLOR
                  </button>
                  <button 
                    onClick={() => setSettings({ ...settings, paletteMode: 'monochrome' })}
                    className={`h-7 rounded text-[9px] font-mono font-bold transition-all border ${
                      settings.paletteMode === 'monochrome' 
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' 
                        : 'bg-[#2c2c34]/40 border-white/5 text-slate-400 hover:text-white hover:bg-[#2c2c34]/80'
                    }`}
                  >
                    MONO
                  </button>
                </div>

                {/* Optional Dropdown for all (in case user wants 16bit) */}
                <select
                  value={settings.paletteMode}
                  onChange={(e) => setSettings({ ...settings, paletteMode: e.target.value as any })}
                  className="w-full bg-[#0c0c0e] border border-white/5 rounded p-1.5 mt-1 text-[10px] text-slate-300 font-mono outline-none"
                >
                  <option value="original">Originales (Sin límites)</option>
                  <option value="8bit">8-bit Quantized (256 colores)</option>
                  <option value="16bit">16-bit Quantized (64 colores)</option>
                  <option value="gameboy">Nintendo GameBoy (4 verdes)</option>
                  <option value="pico8">PICO-8 Palette (16 tonos)</option>
                  <option value="cga">CGA Monitor (Cyan/Magenta)</option>
                  <option value="monochrome">Monocromo B/N</option>
                </select>
              </div>

              {/* DITHERING */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-slate-300 font-semibold uppercase tracking-wider">Tramado (Dither)</span>
                  <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">{settings.ditherStrength}%</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  step="5"
                  value={settings.ditherStrength}
                  disabled={settings.paletteMode === 'original'}
                  onChange={(e) => setSettings({ ...settings, ditherStrength: parseInt(e.target.value) })}
                  className={`w-full h-1 bg-[#0c0c0e] rounded-lg appearance-none cursor-pointer accent-emerald-500 ${
                    settings.paletteMode === 'original' ? 'opacity-20 cursor-not-allowed' : ''
                  }`}
                />
                {settings.paletteMode === 'original' && (
                  <p className="text-[8px] text-amber-500 italic">
                    * Activo solo al elegir una paleta limitada.
                  </p>
                )}
              </div>

              {/* FILTROS PRESETS (Instagram/WhatsApp style) */}
              <div className="space-y-2 pt-3 border-t border-white/5">
                <span className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-indigo-400" />
                  Filtros de Tonalidad
                </span>
                
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: 'none', label: 'Normal', color: 'from-slate-600 to-slate-500' },
                    { id: 'cyberpunk', label: 'Cyber', color: 'from-pink-500 to-cyan-500' },
                    { id: 'vintage', label: 'Vintage', color: 'from-amber-800 to-amber-600' },
                    { id: 'sunset', label: 'Ocaso', color: 'from-orange-500 to-rose-600' },
                    { id: 'emerald', label: 'Esmeralda', color: 'from-emerald-700 to-teal-400' },
                    { id: 'golden', label: 'Dorado', color: 'from-yellow-600 to-amber-500' },
                    { id: 'noir', label: 'Noir', color: 'from-neutral-800 to-neutral-400' },
                    { id: 'lavender', label: 'Lavanda', color: 'from-purple-500 to-indigo-400' },
                  ].map((filter) => {
                    const isSelected = settings.filterMode === filter.id;
                    return (
                      <button
                        key={filter.id}
                        onClick={() => setSettings({ ...settings, filterMode: filter.id as any })}
                        className={`flex flex-col items-center gap-1 p-1 rounded transition-all border group cursor-pointer ${
                          isSelected 
                            ? 'bg-indigo-600/30 border-indigo-400 shadow-md shadow-indigo-600/10' 
                            : 'bg-[#2c2c34]/20 border-white/5 hover:border-white/10 hover:bg-[#2c2c34]/50'
                        }`}
                      >
                        <div className={`w-full h-4 rounded bg-gradient-to-tr ${filter.color} border border-white/10 opacity-80 group-hover:opacity-100 transition-opacity`} />
                        <span className={`text-[8px] font-sans font-medium text-center truncate w-full ${isSelected ? 'text-white font-bold' : 'text-slate-400 group-hover:text-slate-200'}`}>
                          {filter.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Slider de intensidad del filtro de color */}
                {settings.filterMode && settings.filterMode !== 'none' && (
                  <div className="space-y-1.5 pt-1.5">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-400 font-semibold">Intensidad</span>
                      <span className="text-indigo-400 font-bold bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                        {settings.filterIntensity ?? 100}%
                      </span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="100" 
                      step="5"
                      value={settings.filterIntensity ?? 100}
                      onChange={(e) => setSettings({ ...settings, filterIntensity: parseInt(e.target.value) })}
                      className="w-full h-1 bg-[#0c0c0e] rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>
                )}
              </div>

              {/* IMAGE ADJUSTMENTS SECTION */}
              <div className="space-y-4 pt-3 border-t border-white/5">
                <span className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-widest block">Corrección de Imagen</span>
                
                {/* BRIGHTNESS */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span>Brillo</span>
                    <span className="text-indigo-400 font-bold">{settings.brightness > 0 ? `+${settings.brightness}` : settings.brightness}</span>
                  </div>
                  <input 
                    type="range" 
                    min="-80" 
                    max="80" 
                    step="2"
                    value={settings.brightness}
                    onChange={(e) => setSettings({ ...settings, brightness: parseInt(e.target.value) })}
                    className="w-full h-1 bg-[#0c0c0e] rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>

                {/* CONTRAST */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span>Contraste</span>
                    <span className="text-indigo-400 font-bold">{settings.contrast > 0 ? `+${settings.contrast}` : settings.contrast}</span>
                  </div>
                  <input 
                    type="range" 
                    min="-80" 
                    max="80" 
                    step="2"
                    value={settings.contrast}
                    onChange={(e) => setSettings({ ...settings, contrast: parseInt(e.target.value) })}
                    className="w-full h-1 bg-[#0c0c0e] rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>

                {/* SATURATION */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span>Saturación</span>
                    <span className="text-indigo-400 font-bold">{settings.saturation}%</span>
                  </div>
                  <input 
                    type="range" 
                    min="-100" 
                    max="100" 
                    step="2"
                    value={settings.saturation}
                    onChange={(e) => setSettings({ ...settings, saturation: parseInt(e.target.value) })}
                    className="w-full h-1 bg-[#0c0c0e] rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>
              </div>

            </div>
          )}

          {/* GENERATE AND EXPORT ACTION MODULE */}
          {images.length > 0 && (
            <div className="mt-auto pt-3 border-t border-white/5 space-y-2 shrink-0">
              <button 
                onClick={handleExport}
                disabled={images.filter(img => img.selected).length === 0 || !!exportProgress}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-[#111114] disabled:text-slate-600 disabled:border-white/5 text-white border border-indigo-400/20 rounded-lg font-bold text-xs shadow-lg shadow-indigo-900/10 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {exportProgress ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>EXPORTANDO...</span>
                  </>
                ) : images.filter(img => img.selected).length === 1 ? (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>DESCARGAR PIXELART</span>
                  </>
                ) : (
                  <>
                    <FileDown className="w-3.5 h-3.5" />
                    <span>EXPORTAR ZIP ({images.filter(img => img.selected).length} ARCHIVOS)</span>
                  </>
                )}
              </button>

              {exportProgress && (
                <div className="text-[9px] font-mono text-indigo-400 text-center animate-pulse tracking-wide uppercase">
                  {exportProgress}
                </div>
              )}
              
              <p className="text-[9px] text-center text-slate-500 uppercase tracking-widest font-mono">
                Seleccionados: {images.filter(img => img.selected).length} de {images.length} archivos
              </p>
            </div>
          )}

        </div>
        )}

        {/* BENTO 3: SELECTION TRAY / BATCH QUEUE (col-span-9, row-span-2) */}
        {!isMaximized && (
          <div className="col-span-1 md:col-span-9 md:row-span-2 bg-[#1a1a1e] border border-white/10 rounded-xl p-4 flex flex-col gap-2.5 overflow-hidden min-h-0">
          
          <div className="flex justify-between items-center shrink-0">
            <span className="text-[10px] font-bold text-slate-400 tracking-wider font-mono">
              COLA DE PROCESAMIENTO EN LOTE ({images.length} IMÁGENES)
            </span>
            
            {images.length > 0 && (
              <div className="flex gap-4 text-[10px] font-mono">
                <button 
                  onClick={handleSelectAll} 
                  className="text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer uppercase font-bold"
                >
                  SELECCIONAR TODAS
                </button>
                <span className="text-white/10">|</span>
                <button 
                  onClick={handleDeselectAll} 
                  className="text-slate-500 hover:text-white transition-colors cursor-pointer uppercase font-bold"
                >
                  DESMARCAR TODAS
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 flex gap-3 items-center overflow-x-auto min-h-0 pb-1" id="bento-gallery-scroll">
            
            {/* Inline Upload Trigger Frame */}
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="w-24 h-full border-2 border-dashed border-white/10 rounded-lg flex flex-col items-center justify-center text-[10px] text-slate-500 gap-1.5 cursor-pointer hover:bg-white/5 hover:border-indigo-500/50 hover:text-slate-300 transition-all shrink-0 select-none group"
            >
              <span className="text-lg font-bold group-hover:scale-110 transition-transform text-indigo-400">+</span>
              <span className="font-mono text-[9px] uppercase tracking-wider font-semibold">Cargar Archivo</span>
            </div>

            {images.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-slate-600 text-[10px] font-mono uppercase tracking-wider">
                Ninguna imagen cargada. Usa el botón "+" o arrastra una imagen.
              </div>
            ) : (
              images.map((img) => {
                const isActive = img.id === activeId;
                const convertedW = Math.floor(img.originalWidth / settings.pixelSize);
                const convertedH = Math.floor(img.originalHeight / settings.pixelSize);

                return (
                  <div 
                    key={img.id}
                    onClick={() => setActiveId(img.id)}
                    className={`relative w-36 h-full rounded-lg bg-[#111114] border-2 transition-all p-1 flex flex-col justify-between shrink-0 cursor-pointer overflow-hidden ${
                      isActive 
                        ? 'border-indigo-500 ring-4 ring-indigo-500/10' 
                        : 'border-white/5 hover:border-white/10 hover:bg-[#1a1a1e]'
                    }`}
                  >
                    {/* Active checked badge state */}
                    <div 
                      onClick={(e) => toggleSelectImage(img.id, e)}
                      className={`absolute top-1.5 left-1.5 w-5 h-5 rounded border flex items-center justify-center transition-all z-10 ${
                        img.selected 
                          ? 'bg-indigo-600 border-indigo-400 text-white' 
                          : 'bg-black/50 border-white/20 text-transparent hover:border-white/50'
                      }`}
                    >
                      {img.selected && <Check className="w-3.5 h-3.5" />}
                    </div>

                    {/* Quick delete cross icon */}
                    <button 
                      onClick={(e) => handleDeleteImage(img.id, e)}
                      className="absolute top-1.5 right-1.5 w-5 h-5 rounded bg-black/60 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-rose-600 hover:border-rose-500 transition-all z-10 opacity-0 group-hover:opacity-100 md:opacity-100"
                      title="Eliminar de la lista"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>

                    {/* Thumbnail render */}
                    <div className="w-full flex-1 min-h-0 bg-black/30 rounded overflow-hidden flex items-center justify-center relative mb-1 border border-white/5">
                      <img 
                        src={isActive ? (activePixelatedUrl || img.originalUrl) : img.pixelatedUrl} 
                        alt={img.name} 
                        className="max-w-full max-h-full object-contain pointer-events-none"
                        referrerPolicy="no-referrer"
                        style={{ imageRendering: isActive ? 'pixelated' : 'auto' }}
                      />
                    </div>

                    {/* Meta labels */}
                    <div className="px-1 text-[8px] font-mono truncate">
                      <p className="text-white truncate pr-4 font-semibold font-sans">{img.name}</p>
                      <div className="flex justify-between text-slate-500 mt-0.5">
                        <span>{img.originalWidth}×{img.originalHeight}</span>
                        <span className="text-indigo-400 font-bold">{convertedW}×{convertedH}</span>
                      </div>
                    </div>

                  </div>
                );
              })
            )}

          </div>

        </div>
        )}

      </main>

      {/* Footer Status Bar styled exactly like Bento Grid layout */}
      <footer className="h-6 bg-[#0c0c0e] border-t border-white/5 px-4 flex items-center justify-between text-[10px] text-slate-500 shrink-0 select-none">
        <div className="flex gap-4">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>LISTO</span>
          </span>
          <span>|</span>
          <span>SISTEMA: CLIENT-ONLY</span>
          <span>|</span>
          <span>RENDIMIENTO: GPU ACELERADO</span>
        </div>
        <div className="hidden md:flex gap-4">
          <span>ALMACENAMIENTO: PERSISTENTE CACHE</span>
          <span className="text-indigo-400">AUTO-SAVE: ACTIVO</span>
        </div>
      </footer>
      
    </div>
  );
}

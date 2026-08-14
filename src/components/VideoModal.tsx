import React, { useRef, useState } from 'react';
import { Download, Play, Pause, RotateCcw, X, Film, CheckCircle2, Share2 } from 'lucide-react';

interface VideoModalProps {
  videoUrl: string | null;
  videoBlob: Blob | null;
  onClose: () => void;
  onRecordAgain: () => void;
}

export const VideoModal: React.FC<VideoModalProps> = ({
  videoUrl,
  videoBlob,
  onClose,
  onRecordAgain,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [copied, setCopied] = useState(false);

  if (!videoUrl || !videoBlob) return null;

  const sizeMB = (videoBlob.size / (1024 * 1024)).toFixed(2);

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `stone-particle-td-effect-${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div 
        id="video-export-modal"
        className="relative w-full max-w-2xl bg-neutral-950 border border-white/15 rounded-3xl overflow-hidden shadow-2xl flex flex-col"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-neutral-900/60">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400">
              <Film className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">石头粒子 TD 视频已生成</h2>
              <p className="text-xs text-neutral-400 font-mono">
                WebM 60FPS · {sizeMB} MB · 包含鼠标物理动效与音频
              </p>
            </div>
          </div>
          <button
            id="close-video-modal-btn"
            onClick={onClose}
            className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Player */}
        <div className="relative aspect-video bg-black flex items-center justify-center group overflow-hidden">
          <video
            ref={videoRef}
            src={videoUrl}
            autoPlay
            loop
            playsInline
            className="w-full h-full object-contain"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />

          {/* Quick Play/Pause overlay */}
          <button
            id="modal-toggle-video-btn"
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <div className="w-14 h-14 rounded-full bg-neutral-900/80 backdrop-blur-md border border-white/20 flex items-center justify-center text-white shadow-xl hover:scale-105 transition-transform">
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 translate-x-0.5" />}
            </div>
          </button>
        </div>

        {/* Modal Action Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-neutral-900/80 border-t border-white/10 gap-3">
          <button
            id="record-again-btn"
            onClick={() => {
              onClose();
              onRecordAgain();
            }}
            className="px-4 py-2.5 rounded-xl border border-white/10 hover:bg-white/10 text-neutral-300 text-xs font-medium flex items-center gap-2 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重新录制</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              id="download-video-btn"
              onClick={handleDownload}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-2 shadow-lg shadow-orange-500/30 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>下载高清视频文件 (.webm)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

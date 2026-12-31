import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SplashScreen({ onComplete }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
    }, 1450);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: 'easeOut' } }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1C30A3] px-6 text-white"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.14),transparent_55%)]" />

          <div className="relative overflow-hidden px-4 py-3">
            <motion.div
              initial={{ clipPath: 'inset(0 100% 0 0)', scale: 0.98 }}
              animate={{ clipPath: 'inset(0 0% 0 0)', scale: 1 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="text-center"
            >
              <img
                src="/logo-rumahsablon.jpg"
                alt="Logo rumahsablon.2012"
                className="mx-auto mb-4 h-20 w-20 rounded-2xl object-contain shadow-lg sm:h-24 sm:w-24"
              />
              <div className="mb-2 flex items-center justify-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-white/75">
                <span>BANDUNG WORKSHOP</span>
                <span>•</span>
                <span>EST. 2012</span>
              </div>
              <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">
                rumahsablon.2012
              </h1>
            </motion.div>

            <motion.div
              initial={{ left: '-4%', opacity: 1 }}
              animate={{ left: '104%', opacity: [1, 1, 0] }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute bottom-1 top-1 w-1.5 rounded-full bg-emerald-300"
            />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65, duration: 0.35 }}
            className="mt-4 rounded-full border border-white/25 bg-[#0E1A5C]/60 px-4 py-1.5 font-mono text-xs tracking-wider text-white/90"
          >
            SISTEM KEUANGAN • PRODUKSI • GUDANG
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

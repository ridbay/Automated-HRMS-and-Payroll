
import React from 'react';
import { motion } from 'framer-motion';

interface ConfettiParticleProps {
  color: string;
  index: number;
}

const ConfettiParticle: React.FC<ConfettiParticleProps> = ({ color, index }) => {
  const randomX = Math.random() * 200 - 100;
  const randomY = Math.random() * -300 - 100;
  const randomRotate = Math.random() * 360;

  return (
    <motion.div
      initial={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 }}
      animate={{ 
        x: randomX, 
        y: randomY, 
        opacity: 0, 
        scale: 0.5, 
        rotate: randomRotate 
      }}
      transition={{ 
        duration: 1.4 + Math.random() * 0.6, 
        ease: "easeOut",
        delay: index * 0.01 
      }}
      className={`absolute ${index % 3 ? "w-1 h-3" : "w-2 h-2 rounded-full"} ${color} z-toast pointer-events-none`}
      style={{
        left: '50%',
        top: '50%',
      }}
    />
  );
};

interface CelebrationProps {
  active: boolean;
}

const Celebration: React.FC<CelebrationProps> = ({ active }) => {
  if (!active || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;

  // Tenant brand first, with two accents.
  const colors = ['bg-indigo-600', 'bg-indigo-400', 'bg-indigo-200', 'bg-emerald-500', 'bg-amber-400'];

  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-toast flex items-center justify-center">
      {Array.from({ length: 48 }).map((_, i) => (
        <ConfettiParticle 
          key={i} 
          index={i} 
          color={colors[i % colors.length]} 
        />
      ))}
    </div>
  );
};

export default Celebration;

import React from "react";
import { motion } from "motion/react";

const WHATSAPP_URL =
  "https://wa.me/8801611536951?text=Assalamu%20Alaikum%2C%20I%20want%20to%20know%20about%20your%20tutoring%20service.";

interface WhatsAppFloatingButtonProps {
  className?: string;
}

export const WhatsAppFloatingButton: React.FC<WhatsAppFloatingButtonProps> = ({
  className = "bottom-5 right-5 sm:bottom-6 sm:right-6",
}) => {
  return (
    <div className={`fixed z-40 group ${className}`}>
      {/* Desktop-only hover/focus tooltip */}
      <span
        role="tooltip"
        className="hidden md:flex items-center absolute right-full top-1/2 -translate-y-1/2 mr-3 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold shadow-lg border border-slate-700/40 whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 transition-all duration-200 pointer-events-none select-none"
      >
        Chat with us on WhatsApp
      </span>

      <motion.a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        whileHover={{ scale: 1.07, y: -2 }}
        whileTap={{ scale: 0.95 }}
        className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(37,211,102,0.36)] hover:shadow-[0_12px_28px_rgba(37,211,102,0.48)] ring-1 ring-white/25 transition-colors duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/50 cursor-pointer"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 32 32"
          className="w-7 h-7 sm:w-[30px] sm:h-[30px] fill-current"
        >
          <path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.256.588 4.46 1.706 6.404L3.1 29.01l6.766-1.774A12.74 12.74 0 0 0 16.004 28.8c7.06 0 12.8-5.74 12.8-12.8s-5.74-12.8-12.8-12.8zm0 23.436a10.6 10.6 0 0 1-5.408-1.482l-.388-.23-4.016 1.052 1.072-3.916-.252-.402a10.58 10.58 0 0 1-1.624-5.658c0-5.864 4.772-10.636 10.636-10.636 5.864 0 10.636 4.772 10.636 10.636 0 5.864-4.772 10.636-10.656 10.636zm5.834-7.972c-.32-.16-1.894-.934-2.186-1.04-.294-.108-.508-.16-.72.16-.214.32-.826 1.04-1.014 1.254-.186.214-.374.24-.694.08-.32-.16-1.352-.498-2.574-1.588-.952-.85-1.594-1.898-1.78-2.218-.186-.32-.02-.494.14-.654.144-.144.32-.374.48-.56.16-.186.214-.32.32-.534.108-.214.054-.4-.026-.56-.08-.16-.72-1.734-.988-2.374-.26-.624-.524-.54-.72-.55-.186-.01-.4-.01-.614-.01-.214 0-.56.08-.854.4-.294.32-1.12 1.094-1.12 2.668 0 1.574 1.146 3.094 1.306 3.308.16.214 2.256 3.446 5.466 4.832.764.33 1.36.526 1.824.674.766.244 1.464.21 2.016.128.614-.092 1.894-.774 2.16-1.522.268-.746.268-1.386.188-1.522-.08-.134-.294-.214-.614-.374z" />
        </svg>
      </motion.a>
    </div>
  );
};

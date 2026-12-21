"use client";

import { motion } from "framer-motion";
import { Download } from "lucide-react";
import "./index.scss";
import Button from "@/components/ui/Button";
import Header from "@/components/Header";

export default function HeroSection({ isMobile, isMobileMenuOpen, toggleMobileMenu }) {
  return (
    <section id="welcome" className="hero">
      <Header isMobileMenuOpen={isMobileMenuOpen} toggleMobileMenu={toggleMobileMenu} isMobile={isMobile} />
      <motion.div
        className="hero-bg"
        initial={{ opacity: 0, y: -200 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1], delay: 0.1 }}
      >
        <div className="content-box">
          <motion.h1
            initial={{ opacity: 0, y: -200 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1], delay: 0.1 }}
          >
            Программное обеспечение <span>для администрации</span> на проектах Arizona Games
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: -100 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1], delay: 0.2 }}
            className="hero-buttons"
          >
            <Button
              className="secondary primary"
              text="Скачать"
              icon={<Download size={isMobile ? 19 : 20} />}
              href="#download"
            />
            <Button className="secondary" text="Узнать больше" href="#features" />
          </motion.div>
        </div>
        <motion.img
          initial={{ opacity: 0, y: 400 }}
          animate={{ opacity: 0.9, y: 55 }}
          transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1], delay: 0.3 }}
          className="tools"
          src="/backgrounds/tools.png"
        />
        <img className="background-hero" src="/backgrounds/background.png" />
      </motion.div>

      <motion.div
        className="scroll-indicator"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1], delay: 0.7 }}
      >
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{
            duration: 1.5,
            repeat: Number.POSITIVE_INFINITY,
            ease: "easeInOut"
          }}
          className="scroll-box"
        >
          <motion.div
            animate={{ y: [0, 12, 0] }}
            transition={{
              duration: 1.5,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut"
            }}
            className="scroll-dot"
          />
        </motion.div>
      </motion.div>
    </section>
  );
}

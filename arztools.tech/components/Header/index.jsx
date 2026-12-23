"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, LogIn, ShieldEllipsis, User } from "lucide-react";
import "./index.scss";
import Button from "@/components/ui/Button";

export default function Header({ isMobileMenuOpen, toggleMobileMenu, isMobile }) {
  return (
    <header className="header">
      <div className="container">
        <div className="logo-container">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          >
            <img src="/logo.svg" alt="Zeno Tools" className="logo" href="#" />
          </motion.div>
        </div>

        {!isMobile && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
            className="buttons-header"
          >
            <Button
              className="secondary"
              href={"http://auth.zeno.localhost:8082"}
              icon={<LogIn size={20} />}
              text={"Личный кабинет"}
            ></Button>
            <Button
              className="secondary"
              href={"http://admin.zeno.localhost:8081"}
              icon={<ShieldEllipsis size={20} />}
              text={"Admins"}
            ></Button>
          </motion.div>
        )}

        {isMobile && (
          <div className="mobile-toggle">
            <button onClick={toggleMobileMenu}>{isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && isMobile && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="mobile-menu-backdrop"
              onClick={toggleMobileMenu}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: "0%" }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="mobile-menu-drawer"
            >
              <div className="drawer-header">
                <button onClick={toggleMobileMenu} aria-label="Close menu">
                  <X size={24} />
                </button>
              </div>
              <div className="drawer-content">
                <Button
                  className="secondary fill"
                  href={"http://auth.zeno.localhost:8082"}
                  icon={<LogIn size={20} />}
                  text={"Личный кабинет"}
                  onClick={toggleMobileMenu}
                ></Button>
                <Button
                  className="secondary fill"
                  href={"http://admin.zeno.localhost:8081"}
                  icon={<ShieldEllipsis size={20} />}
                  text={"Admins"}
                  onClick={toggleMobileMenu}
                ></Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}

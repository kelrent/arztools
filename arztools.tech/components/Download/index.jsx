"use client";

import "./index.scss";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Shield } from "lucide-react";
import Button from "@/components/ui/Button";
import { useState, useEffect } from "react";

const DEFAULT_VERSION = "Arizona Tools Launcher";
const DEFAULT_RELEASE_DATE = "Последнее обновление: неизвестно";
const ICON_SIZE = 20;
const DATE_FORMAT_OPTIONS = { day: 'numeric', month: 'long', year: 'numeric' };

const ANIMATION_CONFIG = {
  card: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, ease: "easeOut" }
  },
  preview: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, ease: "easeOut" }
  },
  details: {
    initial: { height: 0, opacity: 0 },
    animate: { height: "auto", opacity: 1 },
    exit: { height: 0, opacity: 0 },
    transition: { duration: 0.4, ease: "easeInOut" }
  },
  column: {
    initial: { opacity: 0, x: 0, y: 0 },
    animate: { opacity: 1, x: 0, y: 0 },
    exit: { opacity: 0, x: 0, y: 0 },
    transition: { duration: 0.3, delay: 0.1, ease: "easeOut" }
  }
};

const DOWNLOAD_LINKS = {
  launchers: [
    {
      href: "/download",
      title: "Лаунчер для Windows",
      filename: "[ArizonaToolsLauncher.exe]",
      icon: "/icons/microsoft.svg"
    },
    {
      href: "/download?arizona&mobile",
      title: "Лаунчер для Android",
      filename: "[ArizonaToolsMobile.apk]",
      icon: "/icons/android.svg"
    }
  ],
  archives: [
    {
      href: "/download?arizona&archive",
      title: "Архив для Arizona RP",
      filename: "[arizona_archive.zip]",
      icon: "/icons/zip.svg"
    },
    {
      href: "/download?rodina&archive", 
      title: "Архив для Rodina RP",
      filename: "[rodina_archive.zip]",
      icon: "/icons/zip.svg"
    },
    {
      href: "/download?arizona&mobile&archive",
      title: "Архив для Arizona MOBILE", 
      filename: "[arizona_mobile_archive.zip]",
      icon: "/icons/zip.svg"
    }
  ],
  scripts: [
    {
      href: "/download?arizona&luac",
      title: "Скрипт для Arizona RP",
      filename: "[arztools.luac]",
      icon: "/icons/lua.svg"
    },
    {
      href: "/download?rodina&luac",
      title: "Скрипт для Rodina RP", 
      filename: "[arztools.luac]",
      icon: "/icons/lua.svg"
    },
    {
      href: "/download?arizona&mobile&luac",
      title: "Скрипт для Arizona MOBILE",
      filename: "[arztools.luac]", 
      icon: "/icons/lua.svg"
    }
  ]
};

export default function DownloadSection({ isMobile }) {
  const [version, setVersion] = useState(DEFAULT_VERSION);
  const [releaseDate, setReleaseDate] = useState(DEFAULT_RELEASE_DATE);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [virusTotalLinks, setVirusTotalLinks] = useState({ apk: "", exe: "" });

  useEffect(() => {
    const fetchLauncherInfo = async () => {
      try {
        const response = await fetch("/api/launcher-info");
        const data = await response.json();
        
        if (data.success) {
          setVersion(`Arizona Tools Launcher v${data.version}`);
          
          const date = new Date(data.releaseDate);
          const formattedDate = date.toLocaleDateString('ru-RU', DATE_FORMAT_OPTIONS);
          setReleaseDate(`Последнее обновление: ${formattedDate}`);
        }
      } catch (error) {
        console.error("Ошибка при загрузке информации о лаунчере:", error);
      }
    };

    const fetchVirusTotalLinks = async () => {
      try {
        const response = await fetch("/data/virustotal.json");
        const data = await response.json();
        setVirusTotalLinks(data);
      } catch (error) {
        console.error("Ошибка при загрузке ссылок VirusTotal:", error);
      }
    };

    fetchLauncherInfo();
    fetchVirusTotalLinks();
  }, []);

  const toggleDetails = () => setIsDetailsOpen(!isDetailsOpen);

  const createButton = (text, href, isPrimary) => (
    <Button
      className={isPrimary ? "primary" : "secondary"}
      text={text}
      icon={<Download size={ICON_SIZE} />}
      href={href}
    />
  );

  const getMainButton = () => {
    if (isMobile) {
      return createButton(
        "Скачать для Android",
        "/download?arizona&mobile", 
        true
      );
    } else {
      return createButton(
        "Скачать для Windows",
        "/download",
        true
      );
    }
  };

  const getAdditionalLaunchers = () => {
    if (isMobile) {
      return DOWNLOAD_LINKS.launchers.filter(link => link.href === "/download");
    } else {
      return DOWNLOAD_LINKS.launchers.filter(link => link.href === "/download?arizona&mobile");
    }
  };

  const renderDownloadLink = (link) => (
    <a key={link.href} href={link.href} className="download-link">
      <img 
        src={link.icon} 
        alt={
          link.icon.includes('zip') ? 'ZIP' : 
          link.icon.includes('lua') ? 'Lua' :
          link.icon.includes('microsoft') ? 'Windows' :
          link.icon.includes('android') ? 'Android' : 'File'
        } 
        className="file-icon" 
      />
      <span className="link-content">
        {link.title}
        <span className="filename">{link.filename}</span>
      </span>
    </a>
  );

  const renderDownloadColumn = (links, columnKey) => (
    <motion.div 
      key={columnKey}
      className="download-column"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, delay: 0.1, ease: "easeOut" }}
    >
      {links.map(renderDownloadLink)}
    </motion.div>
  );

  const renderSafetyNote = () => {
    const virusTotalLink = isMobile ? virusTotalLinks.apk : virusTotalLinks.exe;
    
    if (!virusTotalLink) {
      return null;
    }
    
    return (
      <div className="safety-note">
        <Shield size={16} />
        <span>
          <a href={virusTotalLink} target="_blank" rel="noopener noreferrer">
            Проверено VirusTotal
          </a>
        </span>
      </div>
    );
  };

  const renderAdditionalDownloads = () => (
    <div className="additional-downloads">
      <button 
        className="download-summary"
        onClick={toggleDetails}
      >
        <span className={`arrow ${isDetailsOpen ? 'open' : ''}`}>▶</span>
        Другие варианты загрузки
      </button>
      <AnimatePresence>
        {isDetailsOpen && (
          <motion.div 
            className="download-links"
            {...ANIMATION_CONFIG.details}
            style={{ overflow: "hidden" }}
          >
            <div className="additional-launcher-section">
              {getAdditionalLaunchers().map(renderDownloadLink)}
            </div>
            <div className="download-columns-grid">
              {renderDownloadColumn(DOWNLOAD_LINKS.archives, 'archives')}
              {renderDownloadColumn(DOWNLOAD_LINKS.scripts, 'scripts')}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderButtons = () => (
    <div className="buttons">
      {getMainButton()}
      {renderSafetyNote()}
    </div>
  );

  const renderPreview = () => (
    <motion.div
      {...ANIMATION_CONFIG.preview}
      className="preview"
    >
      <div className="launcher-preview">
        <img src="/backgrounds/launcher.png" alt="Arizona Tools Launcher" className="image" />
        <div className="launcher-info">
          <p className="version">{version}</p>
          <p className="date">{releaseDate}</p>
        </div>
      </div>
    </motion.div>
  );

  return (
    <section id="download" className="download">
      <div className="container">
        <motion.div
          {...ANIMATION_CONFIG.card}
          className="download-card"
        >
          <div className="content-grid">
            <div className="text-block">
              <h2 className="title">{`Скачать ${isMobile ? "\n" : ""} Arizona Tools`}</h2>
              <p className="description">
                Загрузите наш собственный лаунчер и не морочьте себе голову с установкой. Всё выполняется «в два клика»,
                вам лишь останется зайти в игру и начать пользоваться скриптом
              </p>
              {renderButtons()}
              {renderAdditionalDownloads()}
            </div>
            {renderPreview()}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

"use client";

import { motion, AnimatePresence, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import "./index.scss";

export default function ProjectsSection({
  onlineDetailed = { arizona: 0, rodina: 0, five: 0 },
  onlineCount = 0,
  totalUsers = 0
}) {
  const projects = [
    {
      name: "Arizona Online",
      logo: "/projects/arizona-rp.svg",
      online: onlineDetailed.arizona,
      key: "arizona",
      background: "/backgrounds/arizona_rp.jpg"
    },
    {
      name: "Rodina Online",
      logo: "/projects/rodina-rp.svg",
      online: onlineDetailed.rodina,
      key: "rodina",
      background: "/backgrounds/rodina_rp.jpg"
    },
    {
      name: "Arizona V",
      logo: "/projects/arizona-v.svg",
      online: onlineDetailed.five,
      key: "five",
      background: "/backgrounds/arizona_v.webp"
    }
  ];

  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-200px" });
  const [startContent, setStartContent] = useState(false);
  const xOffsets = [-20, 0, 20];

  useEffect(() => {
    if (inView) {
      setTimeout(() => setStartContent(true), 100);
    }
  }, [inView]);

  return (
    <section id="projects" className="projects" ref={ref}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="projects-title"
      >
        <h2>Работаем на всех проектах</h2>
      </motion.div>

      <div className="projects-list">
        {projects.map((project, index) => (
          <motion.div
            key={project.key}
            className="project-card"
            initial={{ opacity: 0, x: xOffsets[index] }}
            animate={startContent ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <div className="project-content">
              <div className="project-logo">
                <img src={project.logo || "/placeholder.svg"} alt={project.name} />
              </div>
              <div className="project-info">
                <h3>{project.name}</h3>
                <div className="project-online">
                  <span className="online-count">{project.online}</span>
                  <div className="online-dot" />
                  <span className="online-label">онлайн</span>
                </div>
              </div>
            </div>
            <div className="project-hover-img">
              <img src={project.background} alt={`${project.name} banner`} />
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={startContent ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="statistics__container"
      >
        <div className="statistics__block">
          <div className="statistics__content">
            <div className="statistics__item">
              <div className="statistics__value statistics__value--total">{`>${(Math.floor(totalUsers / 1000) * 1000).toLocaleString("ru-RU")}`}</div>
              <div className="statistics__label">пользователей</div>
            </div>

            <div className="statistics__divider" />

            <div className="statistics__item">
              <div className="statistics__online-wrapper">
                <div className="statistics__online-number">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={onlineCount}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, position: "absolute" }}
                      transition={{ duration: 0.3 }}
                      className="statistics__value statistics__value--online"
                    >
                      {onlineCount}
                    </motion.div>
                  </AnimatePresence>
                </div>
                <div className="statistics__dot" />
              </div>
              <div className="statistics__label">текущий онлайн</div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

"use client";
import { useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useHashScrollSpy } from "@/hooks/use-hash-scroll-spy";
import HeroSection from "@/components/Hero";
import FeaturesSection from "@/components/Features";
import Footer from "@/components/Footer";
import ProjectsSection from "@/components/Projects";
import YouTubersSection from "@/components/YouTubers";
import DownloadSection from "@/components/Download";

export default function HomePage({ onlineData }) {
  useHashScrollSpy(["welcome", "features", "projects", "youtubers", "download"]);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isMobile = useIsMobile();

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <div className="content-wrapper">
      <HeroSection isMobile={isMobile} isMobileMenuOpen={isMobileMenuOpen} toggleMobileMenu={toggleMobileMenu} />
      <FeaturesSection />
      <ProjectsSection
        onlineDetailed={onlineData?.online_detailed}
        onlineCount={onlineData?.online}
        totalUsers={onlineData?.users_count}
      />
      <YouTubersSection />
      <DownloadSection isMobile={isMobile} />
      <Footer />
    </div>
  );
}

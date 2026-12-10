import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import HeroSection from '../components/home/HeroSection';
import AboutUsSection from '../components/home/AboutUsSection';
import ServicesSection from '../components/home/ServicesSection';
import CourierCompaniesSection from '../components/home/CourierCompaniesSection';
import Footer from '../components/layout/Footer';

export default function HomePage() {
  const pickupInputRef = useRef(null);
  const location = useLocation();

  const handleFocusCalculator = () => {
    const el =
      document.getElementById('compare-rates') || document.getElementById('calculator');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(() => {
      pickupInputRef.current?.focus();
    }, 350);
  };

  useEffect(() => {
    if (location.state?.focusCalculator) {
      const timer = setTimeout(() => {
        handleFocusCalculator();
      }, 120);
      return () => clearTimeout(timer);
    }

    if (location.hash) {
      const rawId = location.hash.replace('#', '');
      const targetId = rawId === 'courier-partners' ? 'courier-companies' : rawId;
      const timer = setTimeout(() => {
        const target = document.getElementById(targetId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
      return () => clearTimeout(timer);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
    return undefined;
  }, [location.hash, location.state]);

  return (
    <div className="flex min-h-screen flex-col bg-[#101C2C]">
      <Navbar onFocusCalculator={handleFocusCalculator} />
      <main className="flex-1">
        <HeroSection
          pickupInputRef={pickupInputRef}
          onCompareClick={handleFocusCalculator}
          initialShipment={location.state?.shipment || null}
        />
        <AboutUsSection onCompareClick={handleFocusCalculator} />
        <ServicesSection onCompareClick={handleFocusCalculator} />
        <CourierCompaniesSection onCompareClick={handleFocusCalculator} />
      </main>
      <Footer />
    </div>
  );
}

import React, { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Footer from "../components/customer/Footer";
import Header from "../components/customer/Header";

export default function CustomerLayout() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="relative min-h-screen w-full bg-gray-200 overflow-auto scrollbar-hide">
      <Header />
      <div className="w-full min-h-screen scrollbar-hide">
        <Outlet />
      </div>
      <Footer />
    </div>
  );
}

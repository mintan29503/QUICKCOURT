import React from "react";
import { Map } from "lucide-react";
import AccountTab from "./AccountTab";
import { useNavigate } from "react-router-dom";
import { IconSquareRoundedLetterQFilled } from "@tabler/icons-react";

export default function Header() {
  const navigate = useNavigate();

  const handleLogoClick = () => {
    navigate("/customer/home");
  };

  const handleMapClick = () => {
    navigate("/customer/map");
  };

  return (
    <header className="">
      <div
        className="shadow-2xl fixed top-2 left-1/2 -translate-x-1/2 z-50  w-[98%] flex items-center justify-between rounded-2xl bg-white px-6 py-3"
        style={{ boxShadow: "0 4px 24px 0 rgba(0,0,0,0.06)" }}
      >
        <div
          className="flex items-center cursor-pointer "
          onClick={handleLogoClick}
        >
          <IconSquareRoundedLetterQFilled className="w-14 h-14 text-[#00E6AD] rounded-full flex items-center justify-center mr-1" />
          <span className="text-2xl font-bold text-[#00332D]">QuickCourt</span>
        </div>

        <div className="flex items-center space-x-4 ml-6">
          <button
            onClick={handleMapClick}
            className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full transition-all duration-200 border border-gray-200 shadow-sm hover:shadow-md hover:border-[#00e6ad]/50"
            title="Xem bản đồ"
          >
            <Map className="w-5 h-5 text-[#00E6AD]" strokeWidth={1.3} />
            <span className="text-sm font-medium text-gray-700">Bản đồ</span>
          </button>

          <AccountTab />
        </div>
      </div>
    </header>
  );
}

import React from "react";
import {
  IconBrandFacebook,
  IconBrandTwitter,
  IconBrandInstagram,
  IconMail,
  IconSquareRoundedLetterQFilled,
} from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";

export default function Footer() {
  const navigate = useNavigate();

  const handleContactClick = () => {
    navigate("/customer/contact");
  };

  return (
    <footer className="bg-black text-white py-4 border-t border-gray-800">
      <div className="w-full px-16">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center">
            <div className="flex items-center">
              <IconSquareRoundedLetterQFilled className="w-14 h-14 text-[#00E6AD] rounded-full flex items-center justify-center mr-1" />
            </div>
            <span className="text-xl font-bold text-white">QuickCourt</span>
          </div>

          <div className="flex items-center">
            <button
              onClick={handleContactClick}
              className="text-lg font-semibold text-gray-400 hover:text-[#00E6AD] transition-colors cursor-pointer"
            >
              Contact
            </button>
          </div>

          <div className="flex space-x-4 mb-3">
            <a
              href="#"
              className="flex items-center justify-center transition-colors group"
            >
              <IconBrandFacebook
                className="w-10 h-10 text-gray-400 group-hover:text-[#00E6AD] transition-colors"
                stroke={2}
              />
            </a>
            <a
              href="#"
              className="flex items-center justify-center transition-colors group"
            >
              <IconBrandTwitter
                className="w-10 h-10 text-gray-400 group-hover:text-[#00E6AD] transition-colors"
                stroke={2}
              />
            </a>
            <a
              href="#"
              className="flex items-center justify-center transition-colors group"
            >
              <IconBrandInstagram
                className="w-10 h-10 text-gray-400 group-hover:text-[#00E6AD] transition-colors"
                stroke={2}
              />
            </a>
            <a
              href="#"
              className="flex items-center justify-center transition-colors group"
            >
              <IconMail
                className="w-10 h-10 text-gray-400 group-hover:text-[#00E6AD] transition-colors"
                stroke={2}
              />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

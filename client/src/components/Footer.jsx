import React from "react";

const Footer = ({ className }) => {

  return (
    <footer className={`${className} w-full`}>
      <div
        className="w-full h-[50px] flex flex-col items-center justify-center rounded text-white"
        style={{
          background:
            "linear-gradient(to right, #003366, #6699FF, #003366)",
          backgroundColor: "#003366",
        }}
      >
        <div className="text-center">
          <b>Copyright © 2025 Local News Articles. All rights reserved.</b>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

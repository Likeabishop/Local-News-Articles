import React, { useEffect, useState } from "react";
import {
  NavigationMenu,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuViewport,
} from "./ui/navigation-menu";
import { Link, useLocation } from "react-router-dom";

const NavMenu = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const location = useLocation();

  const menuItems = [
    { name: "Review Post", path: "/journalist/edit_message" },
    { name: "Write News Article", path: "/journalist/manage-posts" },
    { name: "View News Articles", path: "/journalist/viewArticles" }
  ];

  useEffect(() => {
    const index = menuItems.findIndex(
      (item) => item.path === location.pathname
    );
    setActiveIndex(index);
  }, [location.pathname]);

  return (
    <div className="w-full flex flex-col bg-gray-300">
      {" "}
      {/* Use flex-col to stack items vertically */}
      <div className="flex justify-center items-center w-full h-[70px]">
        {" "}
        {/* Center navigation menu horizontally */}
        <NavigationMenu>
          <NavigationMenuList className="flex justify-center gap-x-6 p-4">
            {" "}
            {/* Center and add gap between links */}
            {menuItems.map((item, index) => (
              <NavigationMenuItem key={index}>
                <Link
                  to={item.path}
                  onClick={() => setActiveIndex(index)}
                  className={`flex items-center justify-center px-4 py-2 rounded-md transition-all duration-200 ${
                    activeIndex === index
                      ? "bg-gray-700 dark:bg-gray-700 text-white shadow-md"
                      : "bg-white dark:bg-gray-800 text-blue-700 dark:text-white hover:bg-gray-500 dark:hover:bg-gray-700 hover:text-white"
                  }`}
                >
                  <NavigationMenuLink asChild>
                    <span className="font-medium">{item.name}</span>
                  </NavigationMenuLink>
                </Link>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
          <NavigationMenuIndicator />
          <NavigationMenuViewport />
        </NavigationMenu>
      </div>
    </div>
  );
};

export default NavMenu;

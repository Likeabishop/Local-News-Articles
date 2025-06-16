import React, { createContext, useContext, useState, useEffect } from "react";
import translateText from "../utils/TranslateText";
import { jwtDecode } from 'jwt-decode';
import axios from "axios";
import {baseURL} from "../lib/useApi"

// Create context
const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState("en");
  const [translations, setTranslations] = useState({});
  const [loading, setLoading] = useState(true);

  const cache = {}; // cache for dynamic translations
  const staticCache = {}; // cache for static translations

  const translateDynamicText = async (text) => {
    if (!text) return "";
    const key = `${language}:${text}`;
    if (cache[key]) return cache[key];
    const translated = await translateText(text, language);
    cache[key] = translated;
    return translated;
  };

  const loadTranslations = async (langOverride = null) => {
    const targetLang = langOverride || language;
    setLoading(true);
  
    if (staticCache[targetLang]) {
      setTranslations(staticCache[targetLang]);
      setLoading(false);
      return;
    }

    // Define static content
    const defaultText = {
      settings: "Settings",
      languagePreference: "Language Preference",
      enableNotifications: "Enable In-App Notifications",
      preferredLanguage: "Select your preferred language",
      notificationSettings: "Notifications Settings",
      receiveEmailAlerts: "Receive Email Alerts",
      receiveSMSAlerts: "Receive SMS Alerts",
      registerTitle: "User Registration",
      firstName: "First Name",
      lastName: "Last Name",
      email: "Email",
      password: "Password",
      selectRole: "Select Role",
      registerButton: "Register",
      loginPrompt: "Already have an account? Login",
      dashboard: "Dashboard",
      managePatients: 'Manage Patients',
      profile: "Profile",
      post: "Post",
      welcome: "Welcome",
      updateInformation: "Update Information",
      goodWishes: "Have a nice",
      sun: "Sunday",
      mon: "Monday",
      tue: "Tuesday",
      wed: "Wednesday",
      thu: "Thursday",
      fri: "Friday",
      sat: "Saturday",
      unverified: "Unverified",
      verified: "Verified",
      pending: "Pending",
      editProfile: "Edit Profile",
      postList: "Posts",
      searchPosts: "Search Posts",
      trendingNews: "Trending News",
      noCommentsYet: "No comments yet"
    };

    // Check if translations are cached for the current language
    const cachedTranslations = staticCache[language];
    if (cachedTranslations) {
      setTranslations(cachedTranslations);
      setLoading(false);
      return;
    }

    // Fetch translations asynchronously
    const translatedEntries = await Promise.all(
      Object.entries(defaultText).map(async ([key, value]) => {
        const translatedValue = await translateText(value, language);
        return [key, translatedValue];
      })
    );

    const translatedObject = Object.fromEntries(translatedEntries);
    setTranslations(translatedObject);
    staticCache[language] = translatedObject; // Cache translations for the current language
    setLoading(false);
  };

  useEffect(() => {
    loadTranslations();
  }, [language]);

  useEffect(() => {
    const initializeLanguage = async () => {
      const tokenString = localStorage.getItem("authTokens");
      if (!tokenString) {
        loadTranslations();
        return;
      }
  
      try {
        const tokens = JSON.parse(tokenString);
        const decoded = jwtDecode(tokens.access);
  
        const res = await axios.get(`${baseURL}/api/neighbours/`, {
          headers: {
            Authorization: `Bearer ${tokens.access}`,
          },
        });
  
        const allNeighbours = res.data;
        const myNeighbour = allNeighbours.find((n) => n.user === decoded.user_id);
  
        if (myNeighbour && myNeighbour.language) {
          setLanguage(myNeighbour.language); // let useEffect handle loading
        } else {
          setLanguage("en");
        }
      } catch (error) {
        console.error("Failed to initialize language:", error);
        loadTranslations(); // fallback
      }
    };
  
    initializeLanguage();
  }, []);
  

  // Provide the translations, loading state, and translation functions to the context
  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, translations, loading, translateDynamicText }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

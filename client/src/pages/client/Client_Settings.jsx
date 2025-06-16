import React, { useEffect, useState, useContext } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '../../components/ui/accordion';
import { useLanguage } from "../../context/LanguageContext";
import { jwtDecode } from 'jwt-decode';
import AuthContext from "../../context/AuthContext";
import axios from "axios";
import swal from 'sweetalert2';
import {baseURL} from "../../lib/useApi"
import useDocumentTitle from '../../hooks/useDocumentTitle';

const languageCodeMap = {
  English: "en",
  Xhosa: "xh",
  Zulu: "zu",
  Afrikaans: "af"
};

const Client_Settings = () => {
  useDocumentTitle('Settings');

  const { translations, language, setLanguage } = useLanguage();
  const [neighbour, setNeighbour] = useState(null);
  const [error, setError] = useState("");
  const { user, refreshToken } = useContext(AuthContext);
  const tokenString = localStorage.getItem("authTokens");

  let tokens = tokenString ? JSON.parse(tokenString) : null;
  let decodedUser = tokens?.access ? jwtDecode(tokens.access) : null;

  useEffect(() => {
    if (!decodedUser) {
      setError("User data is missing. Please log in.");
      return;
    }

    swal.fire({
            icon: "info",
            title: "Hey Neighbour!",
            text: "You may toggle on different langauges to change a language prefference",
            confirmButtonColor: "#2563EB",
                        toast: true,
                        timer: 6000,
                        position: 'top-right',
                        timerProgressBar: true,
                        showConfirmButton: false,
                    });

    const fetchNeighbour = async () => {
      try {
        // Ensure token is valid
        const currentTime = Date.now() / 1000;
        if (tokens?.access && decodedUser.exp < currentTime) {
          await refreshToken();
          tokens = JSON.parse(localStorage.getItem("authTokens"));
          decodedUser = jwtDecode(tokens.access);
        }

        const response = await axios.get(`${baseURL}/api/neighbours/`, {
          headers: { Authorization: `Bearer ${tokens.access}` },
        });

        if (Array.isArray(response.data) && response.data.length > 0) {
          const foundNeighbour = response.data.find(n => n.user === decodedUser.user_id);
          
          if (foundNeighbour) {
            setNeighbour(foundNeighbour); // Update local state
            setLanguage(foundNeighbour.language); // Update global state
          }
        }
      } catch (err) {
        console.error("Error fetching neighbour:", err);
        setError("Failed to load user data.");
      }
    };

    fetchNeighbour();
  }, []);

  const handleLanguageChange = async (lang) => {
    setLanguage(lang); // Optimistic UI update

    if (!decodedUser) {
      setError('User data is missing. Please try again.');
      return;
    }

    try {
      const currentTime = Date.now() / 1000;
      if (tokens?.access && decodedUser.exp < currentTime) {
        await refreshToken();
        tokens = JSON.parse(localStorage.getItem("authTokens"));
      }

      const response = await axios.patch(
        `${baseURL}/api/neighbours/${neighbour.neighbour_id}/`,
        { language: lang },
        { headers: { Authorization: `Bearer ${tokens.access}` } }
      );

      if (response.status === 200 || response.status === 201) {
        swal.fire({
          title: "Language updated successfully!",
          icon: "success",
          toast: true,
          timer: 6000,
          position: 'top-right',
          timerProgressBar: true,
          showConfirmButton: false,
        });
      } else {
        throw new Error("Failed to update language.");
      }
    } catch (error) {
      console.error('Error updating language:', error);
      setError('There was an error updating the language. Please try again.');
    }
  };

  return (
    <div className='flex justify-between text-black dark:text-white'>
      <div className='flex flex-col flex-1 space-y-4'>
        <div className='pt-1 pl-2'>
          <Card className="scrollable w-[100%] h-full overflow-y-auto flex-1 flex flex-col p-4" style={{ 
            background: 'linear-gradient(to right, #ffffff, #ffffff, #ffffff)' 
          }}>
            <CardContent className="flex flex-col h-full">
              <div className="text-2xl font-semibold mb-2 text-center">
                <b>{translations.settings || "Settings"}</b>
              </div>

              <Accordion type="single" collapsible>
                {/* Language Preference */}
                <AccordionItem value="item-2">
                  <AccordionTrigger className=' cursor-pointer'>{translations.languagePreference || "Language Preference"}</AccordionTrigger>
                  <AccordionContent>
                  <div className="mb-4">
  {error && <p className="text-red-500 text-center">{error}</p>}
  <p className="mb-2 font-medium">{translations.preferredLanguage || "Preferred Language"}:</p>
  <div className="flex flex-col space-y-2">
    {Object.entries(languageCodeMap).map(([langName, langCode]) => (
      <label key={langCode} className="flex items-center space-x-2 cursor-pointer">
        <input 
          type="radio" 
          name="language" 
          value={langCode} 
          checked={language === langCode} 
          onChange={() => handleLanguageChange(langCode)} 
        />
        <span>{langName}</span>
      </label>
    ))}
  </div>
</div>

                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default Client_Settings;

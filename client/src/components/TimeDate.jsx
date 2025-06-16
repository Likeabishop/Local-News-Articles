import React, { useEffect, useState } from 'react';


const formatDate = (date) => {
  const day = date.getDate();
  const daySuffix = getDaySuffix(day);
  const month = date.toLocaleString('default', { month: 'short' }); 
  const year = date.getFullYear();

  return `${day}${daySuffix} ${month} ${year}`;
};


const getDaySuffix = (day) => {
  if (day > 3 && day < 21) return 'th';
  switch (day % 10) {
    case 1: return 'st';
    case 2: return 'nd';
    case 3: return 'rd';
    default: return 'th';
  }
};

const TimeDate = () => {
 
  const [currentTime, setCurrentTime] = useState('');  
  const [currentDate, setCurrentDate] = useState('');  
  
  useEffect(() => {
    const updateTimeAndDate = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString());
      setCurrentDate(formatDate(now)); 
    };

    const timer = setInterval(updateTimeAndDate, 1000); 
    return () => clearInterval(timer); 
  }, []);

  return (
    <div>
      <p className='font-extrabold'> {currentTime}  {currentDate} </p>
      
    </div>
  );
};

export default TimeDate;

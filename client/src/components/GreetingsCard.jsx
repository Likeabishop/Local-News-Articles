import React, { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarDays } from '@fortawesome/free-regular-svg-icons';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';
import { Link, useLocation } from 'react-router-dom';
import SearchBar from './SearchBar';
import SettingsIcon from '@mui/icons-material/Settings';
import Notification from '@mui/icons-material/Notifications';
import TimeDate from './TimeDate';
import moment from 'moment';
import MessageForm from "./MessageForm"; 
import PropTypes from 'prop-types';
import { FaHeart, FaRetweet, FaComment, FaBook } from 'react-icons/fa';
import EditProfileForm from './EditProfileForm';
import swal from 'sweetalert2';
import { useWebSocket } from "../hooks/useWebSockets";
import {baseURL, WSURL} from "../lib/useApi";
import axios from "axios";
import { FaUser } from 'react-icons/fa';

const GreetingsCard = ({
  geocodeLocation,
  setGeocodeLocation,
  areaFilter,
  setAreaFilter,
  filteredMessages,
  postStatusFilter,  // New prop for post status filter
  setPostStatusFilter,
  newsArticles,
  setNewsArticle,
  setNewsArticles,
  status,
  setStatus,
  searchQuery,
  setSearchQuery,
  handleSearchChange,
  newsArticle,
  showForm,
  showCommentForm,
  selectedPost,
  setShowForm,
  setShowCommentForm,
  setSelectedPost,
  postUserData,
  postData,
  setPostData,
  setPostUserData,
  setPostNeighbourData,
  neighbours,
  users,
  messages,
  commentingOn,
  setCommentingOn,
  comments,
  handleExpandPost,
  articleViewModal,
  setArticleViewModal,
  setNeighbour,
  neighbour,
  translations,
  decodedUser
  }) => {

  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation(); // Get the current location
  const [dayOfWeek, setDayOfWeek] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const [hasNewNotifications, setHasNewNotifications] = useState(false);
  const [personalNotifications, setPersonalNotifications] = useState([]);
  const tokenString = localStorage.getItem('authTokens');
  const tokens = JSON.parse(tokenString);
console.log("newsArticle:", newsArticle)
  const notificationSocketUrl = decodedUser?.user_id && tokens?.access
  ? `${WSURL}/notifications/${decodedUser.user_id}/`
  : null;

  const {
    messages: notifications,
    isConnected: notificationsConnected,
  } = useWebSocket(notificationSocketUrl);

  const uniqueAreas = Array.from(
  new Set(
    Object.values(geocodeLocation || {})
      .map(loc => loc?.city || 'Unknown')
      .filter(city => city !== 'Unknown') // Optional: filter out 'Unknown' if you don't want it
  )
).sort(); // Sort alphabetically

  // Post status filter options
  const postStatusOptions = [
    { value: 'all', label: translations?.allPosts || 'All Posts' },
    { value: 'verified', label: translations?.verifiedPosts || 'Verified' },
    { value: 'pending', label: translations?.pendingPosts || 'Pending' },
    { value: 'unverified', label: translations?.unverifiedPosts || 'Unverified' },
  ];

  const toggleDropdown = () => {
    setIsOpen((prev) => !prev);
  };

  useEffect(() => {
    if (translations?.sun) {
      const days = [
        translations.sun, translations.mon, translations.tue,
        translations.wed, translations.thu, translations.fri, translations.sat
      ];
      const currentDay = new Date().getDay();
      setDayOfWeek(days[currentDay]);
    }
  }, [translations]);

  useEffect(() => {
    if (personalNotifications?.length > 0) {
      setHasNewNotifications(true);
    }
  }, [personalNotifications]);


  const handleNotificationClick = async (e) => {
    e.stopPropagation(); // This is crucial
    e.preventDefault(); // Add this for good measure
    setShowNotificationDropdown((prev) => !prev);
    setHasNewNotifications(false);  // reset green dot when opened

    // Update articles state
    const [articleResponse] = await Promise.all([
            axios.get(`${baseURL}/api/newsarticles/`, {
              headers: { Authorization: `Bearer ${tokens.access}` }
            }),
          ]);

          if (Array.isArray(articleResponse.data)) {
            setNewsArticles(articleResponse.data);
          }
  };

  const handleViewArticle = (articleId) => {
          
    const latestArticle = newsArticles
      .filter((article) => article.article_id === articleId)
      .reduce((latest, current) => 
        !latest || new Date(current.created_date) > new Date(latest.created_date) ? current : latest,
        null
      );
  
    if (latestArticle) {
      setNewsArticle(latestArticle);
      setArticleViewModal(true);
    } else {
      swal.fire({
        title: "No post found for this news article.",
        icon: "info",
        toast: true,
        timer: 4000,
        position: "top-right",
        timerProgressBar: true,
        showConfirmButton: false,
      });
    }
  };
  
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.notification-dropdown') && showNotificationDropdown) {
        setShowNotificationDropdown(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showNotificationDropdown]);

  useEffect(() => {
    if (newsArticle?.article_id) {
      setPersonalNotifications((prev) => prev.filter(n => n.article_id !== newsArticle.article_id));
    }
  }, [newsArticle]);


  useEffect(() => {
    if (!notifications || notifications.length === 0) return;

    const latest = notifications[notifications.length - 1];

    if (latest?.title && latest?.article_id) {
      // Avoid duplicates
      setPersonalNotifications((prev) => {
        const exists = prev.some(n => n.article_id === latest.article_id);
        if (exists) return prev;

        // Optional: show pop-up
        swal.fire({
          title: latest.title,
          text: latest.message,
          icon: "info",
          toast: true,
          timer: 4000,
          position: 'top-right',
          timerProgressBar: true,
          showConfirmButton: false,
        });

        return [...prev, latest];
      });
    }
  }, [notifications]);

  return (
    <div className='flex'> {/* Use flex to arrange items horizontally */}
      <Card className="flex w-[450px] h-[140px] text-white pr-6 pt-2" 
            style={{ 
              background: 'linear-gradient(to right, #001f3f, #007bff, #001f3f)' // light gradient colors
            }}
      >
        {/* Flex container for content and image */}
        {/* Flex container to separate content and image */}
        <div className="flex w-full justify-between items-start">
    
    {/* Main content area */}
    <div className="flex-grow flex flex-col justify-between">
          
          <CardHeader className="flex text-lg font-bold"> {/* Removed padding */}
            <div className="flex items-center space-x-2">
              <FontAwesomeIcon className="flex items-center space-x-2" icon={faCalendarDays} />
              <TimeDate />
            </div>
          </CardHeader>

          <CardContent className="flex items-center"> {/* Centering content */}
            <span>{translations.welcome || 'Welcome'}, {decodedUser ? `${decodedUser.first_name} ${decodedUser.last_name}` : "User"}!</span> {/* Centered text */}
            {/* Dropdown Form */}
            {(showForm || showCommentForm) && (
              <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
                <div className="rounded-lg shadow-lg max-w-lg">
                  <MessageForm status={status} commentingOn={commentingOn} isComment={showCommentForm} onClose={() => { setShowForm(false); setShowCommentForm(false); }}  />
                </div>
              </div>
            )}
          </CardContent>

          <CardFooter className="flex justify-between"> {/* Removed padding */}
            <span>{translations.goodWishes || 'Have a nice'} {dayOfWeek}!</span>
          </CardFooter>
        </div>

          {/* Profile image on the right */}
          {neighbour?.profilePicture ? (
                  <img
                    src={`data:image/jpeg;base64,${neighbour.profilePicture}`}
                    alt="Profile"
                    className="w-30 h-30 rounded-full"
                  />
                ) : (
  <div className="w-30 h-30 rounded-full bg-gray-300 flex items-center justify-center">
    <FaUser className="text-gray-600 text-7xl" />
  </div>)}
        </div>
      </Card>

      {articleViewModal && newsArticle && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                  <div className="bg-white p-8 rounded-lg w-5/6 max-h-[90vh] overflow-y-auto shadow-lg">
                  {/* Title */}
                  <div className="flex justify-between items-center border-b pb-4 mb-4">
                      <h2 className="text-3xl font-bold">News Article Details</h2>
                      <button
                      onClick={() => setArticleViewModal(false)}
                      className="text-red-600 text-xl font-semibold"
                      >
                      ✕
                      </button>
                  </div>
      
                  {/* Article Content */}
                  <div className="space-y-4">
                      <p className="whitespace-pre-line"><strong>Title:</strong> {newsArticle.title}</p>
                      <p className="whitespace-pre-line"><strong>Content:</strong> {newsArticle.content}</p>
                      <p>
                          <strong>Image sources:</strong> 
                          <br/>
                          {newsArticle.pictures}
                      </p>
                      <p><strong>Created At:</strong> {moment(newsArticle.created_at).format("YYYY-MM-DD HH:mm:ss")}</p>
                  </div>
      
                  {/* Pictures Section */}
{newsArticle.images && newsArticle.images.length > 0 && (
  <div className="mt-6">
    <h3 className="text-xl font-semibold mb-2">Attached Pictures</h3>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {newsArticle.images.map((imageObj, index) => (
        <img 
          key={imageObj.image_id} 
          src={`data:image/jpeg;base64,${imageObj.image}`} 
          alt={`Report Image ${index + 1}`} 
          className="w-full h-64 object-cover rounded-lg shadow-md"
        />
      ))}
    </div>
  </div>
)}
      
                  {/* Close Button */}
                  <div className="flex justify-end mt-6">
                      <button
                      onClick={() => setArticleViewModal(false)}
                      className="bg-red-600 text-white px-6 py-2 rounded-lg text-lg"
                      >
                      Close
                      </button>
                  </div>
                  </div>
              </div>
              )}

              <div className="p-4 rounded-lg">
                {/* Notification and Settings */}
                <div className="flex justify-start space-x-4 space-y-8">
                  <Link to='/settings'><SettingsIcon className="mr-2" style={{ fontSize: '42px' }} /></Link> {/* Set custom size */}
                    <div className="relative">
                      <Notification 
                        onClick={handleNotificationClick} 
                        className="mr-2 cursor-pointer" 
                        style={{ fontSize: '42px' }} 
                      />
            
                      {hasNewNotifications && (
                        <span className="absolute top-0 right-0 bg-green-500 border border-white text-white text-[10px] rounded-full w-5 h-5 flex items-center justify-center">
                          {personalNotifications.length}
                        </span>
                      )}

                      {/* Dropdown */}
                      {showNotificationDropdown && (
                        <div className="absolute right-0 mt-2 w-80 max-h-96 bg-white shadow-lg rounded-lg overflow-y-auto z-50 text-black">
                          <div className="p-3 border-b font-bold text-lg bg-gray-100">Notifications</div>
                          {personalNotifications.length === 0 ? (
                            <div className="p-4 text-sm text-gray-500">No notifications yet</div>
                          ) : (
                            personalNotifications.map((notification, index) => (
                              <div
                                key={index}
                                onClick={() => {
                                  handleViewArticle(notification.article_id);  // Your existing handler
                                  setArticleViewModal(true);
                                  setShowNotificationDropdown(false);
                                }}
                                className="p-4 hover:bg-gray-100 cursor-pointer border-b"
                              >
                                <div className="font-semibold">{notification.title}</div>
                                <div className="text-sm text-gray-600">{notification.message}</div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>

                </div>
      
          <div className='flex-1'>
            

            {/* Container for both dropdowns */}
            <div className="flex items-center space-x-2"> {/* Added ml-4 for margin and space-x-4 for spacing between dropdowns */}
              {/* Post Status Filter Dropdown */}
              {(location.pathname === '/dashboard' || location.pathname === '/profile') && (
                <div className="flex items-center">
                  <select
                    value={postStatusFilter}
                    onChange={(e) => setPostStatusFilter(e.target.value)}
                    className="cursor-pointer border rounded-md p-2 bg-white text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {postStatusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Area Filter Dropdown */}
              {location.pathname !== '/dashboard' && location.pathname === '/profile' ? (
                <button 
                onClick={() => setShowEditModal(true)}
                className="cursor-pointer bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 mt-2"
              >
                {translations.editProfile || 'Edit Profile'}
              </button>
            
                ) : (
                <div className="flex items-center">
                  <select
                    value={areaFilter}
                    onChange={(e) => setAreaFilter(e.target.value)}
                    className="cursor-pointer border rounded-md p-2 bg-white text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">{uniqueAreas.length > 0 ? 'All Areas' : 'Loading Areas...'}</option>
                    {uniqueAreas.map((city, index) => (
                      <option key={index} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
            {/* Start */}
            
        </div>

      {/* Patient Search Bar - render only on ManagePatients page */}
      {(location.pathname === '/dashboard' || location.pathname === '/profile') && ( // Adjust path as needed
        <div className="ml-auto">
          <SearchBar
            searchQuery={searchQuery} 
            setSearchQuery={setSearchQuery} 
            handleSearchChange={handleSearchChange} 
            placeholder={translations.searchPosts || 'Search Posts' + '...'}
          />
        </div>
      )}
      {(showEditModal ) && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="rounded-lg shadow-lg w-[450px] max-w-lg">
            <EditProfileForm 
              onClose={() => { setShowEditModal(false); }}
              neighbour={neighbour}
              setNeighbour={setNeighbour}
            />
          </div>
        </div>
      )}
    </div>
  )
}

GreetingsCard.propTypes = {
  searchQuery: PropTypes.string.isRequired,
  setSearchQuery: PropTypes.func.isRequired,
  handleSearchChange: PropTypes.func.isRequired,
  newsArticle: PropTypes.object,
  showForm: PropTypes.bool,
  showCommentForm: PropTypes.bool,
  selectedPost: PropTypes.object,
  setShowForm: PropTypes.func,
  setShowCommentForm: PropTypes.func,
  setShowProfileForm: PropTypes.func,
  setSelectedPost: PropTypes.func,
  postUserData: PropTypes.object,
  postData: PropTypes.object,
  setPostData: PropTypes.func,
  setPostUserData: PropTypes.func,
  setPostNeighbourData: PropTypes.func,
  neighbours: PropTypes.array,
  setNeighbour: PropTypes.func,
  neighbour: PropTypes.object,
  users: PropTypes.object,
  messages: PropTypes.array,
  commentingOn: PropTypes.string,
  setCommentingOn: PropTypes.func,
  comments: PropTypes.array,
  handleExpandPost: PropTypes.func,
  handleViewArticle: PropTypes.func,
  articleViewModal: PropTypes.bool,
  setArticleViewModal: PropTypes.func,
  translations: PropTypes.object,
  decodedUser: PropTypes.object,
  setNewsArticle: PropTypes.object,
  newsArticles: PropTypes.array,
  setNewsArticles: PropTypes.func,
  postStatusFilter: PropTypes.string,  // New prop type
  setPostStatusFilter: PropTypes.func,
  filteredMessages: PropTypes.array,
  setAreaFilter: PropTypes.func,
  geocodeLocation: PropTypes.object,
  setGeocodeLocation: PropTypes.func,
};

export default GreetingsCard
import React, { useEffect, useState, useContext } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import swal from 'sweetalert2';
import moment from 'moment';
import AuthContext from '../../context/AuthContext';
import { FaBook, FaComment, FaRetweet } from 'react-icons/fa';
import {usePost} from '../../context/PostContext';
import { useLanguage } from "../../context/LanguageContext";
import GreetingsCard from "../../components/GreetingsCard";
import {baseURL} from "../../lib/useApi"
import { FaUser } from 'react-icons/fa';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const Client_Profile = () => {
  useDocumentTitle('Profile');

  const [showCommentForm, setShowCommentForm] = useState(false);
  const [commentingOn, setCommentingOn] = useState(null);
  const [messages, setMessages] = useState([]);
  const [comments, setComments] = useState([]);
  const [users, setUsers] = useState([]);
  const [neighbours, setNeighbours] = useState([]);
  const [neighbour, setNeighbour] = useState();
  const [postUserData, setPostUserData] = useState();
  const [postNeighbourData, setPostNeighbourData] = useState();
  const [postData, setPostData] = useState();
  const { showForm, setShowForm, selectedPost, setSelectedPost } = usePost();
  const [searchQuery, setSearchQuery] = useState('');
  const [newsArticle, setNewsArticle] = useState();
  const [newsArticles, setNewsArticles] = useState();
  const [articleViewModal, setArticleViewModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dayOfWeek, setDayOfWeek] = useState('');
  const [dropdownOpenId, setDropdownOpenId] = useState(null);
  const [translatedText, setTranslatedText] = useState("");
  const [translatedMessages, setTranslatedMessages] = useState([]);
  
  const tokenString = localStorage.getItem('authTokens');
  const token = JSON.parse(tokenString);
  const decodedUser = jwtDecode(token.access);
  const { translations, translateDynamicText } = useLanguage();
  const handleSearchChange = (e) => setSearchQuery(e.target.value);
  

  const toggleDropdown = (message_id) => {
    setDropdownOpenId((prev) => (prev === message_id ? null : message_id));
  };
  
  const handleDelete = async (message_id) => {
    const confirmed = await swal.fire({
      title: "Are you sure?",
      text: "This post will be permanently deleted.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!",
    });
  
    if (confirmed.isConfirmed) {
      try {
        await axios.delete(`${baseURL}/api/messages/${message_id}/`, {
          headers: {
            Authorization: `Bearer ${token.access}`,
          },
        });
  
        // Remove deleted message from the state
        setMessages((prevMessages) => prevMessages.filter(message => message.message_id !== message_id));
        swal.fire({
          title: "The post has been deleted.",
          icon: "success",
          toast: true,
          timer: 4000,
          position: "top-right",
          timerProgressBar: true,
          showConfirmButton: false,
        });
  
        // Also close the post detail view if the deleted one was open
        if (selectedPost && selectedPost.message_id === message_id) {
          setSelectedPost(null);
        }
  
      } catch (error) {
        console.error("Delete failed:", error);
        swal.fire("Error", "Something went wrong while deleting the post.", "error");
      }
    }
  
    setDropdownOpenId(null); // close dropdown
  };
  
  

  const filteredMessages = translatedMessages
    .filter(message => {
      // Match the current user's ID with the neighbour's user
      const neighbour = neighbours.find(n => n.neighbour_id === message.neighbour);
      return neighbour && neighbour.user === decodedUser.user_id;
    })
    .filter(message =>
      message.content?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  
  const handleExpandPost = (message) => {
    // Optionally fetch additional data like comments
  };

  const handleViewNewsArticle = (messageId) => {
        const latestReport = newsArticles
          .filter((r) => r.message === messageId)
          .reduce((latest, current) => 
            !latest || new Date(current.created_date) > new Date(latest.created_date) ? current : latest,
            null
          );
    
        if (latestReport) {
          setNewsArticle(latestReport);
          setArticleViewModal(true);
        } else {
          swal.fire({
            title: "No news article found for this post.",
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
    const fetchData = async () => {
      if (token && decodedUser) {
        
        try {
          const [neighbourResponse, messageResponse, userResponse, reportResponse] = await Promise.all([
            axios.get(`${baseURL}/api/neighbours/`, {
              headers: { Authorization: `Bearer ${token.access}` }
            }),
            axios.get(`${baseURL}/api/messages/`, {
              headers: { Authorization: `Bearer ${token.access}` }
            }),
            axios.get(`${baseURL}/api/users/`, {
              headers: { Authorization: `Bearer ${token.access}` }
            }),
            axios.get(`${baseURL}/api/newsarticles/`, {
              headers: { Authorization: `Bearer ${token.access}` }
            }),
          ]);

          // Show alert when the page loads
        swal.fire({
          title: "Contact Admin to Update Fields",
          text: "If you need to update fields like first name, last name, or email, please contact the admin.",
          icon: "info",
          toast: true,
          timer: 7000,
          position: 'top-right',
          timerProgressBar: true,
          showConfirmButton: false,
        });
  
          if (Array.isArray(userResponse.data)) {
            // Store users in an object for easy lookup
            const userMap = {};
            userResponse.data.forEach(user => {
              userMap[user.user_id] = user;
            });
            setUsers(userMap);

          }
  
          if (Array.isArray(neighbourResponse.data)) {
            setNeighbours(neighbourResponse.data);
          }

          if (Array.isArray(messageResponse.data)) {
            setMessages(messageResponse.data);
          }

          if (Array.isArray(reportResponse.data)) {
            setNewsArticles(reportResponse.data);
          }
        } catch (error) {
          console.error("Error fetching data:", error);
        }
        setLoading(false);
      }
    };
  
    fetchData();
  }, []);

  useEffect(() => {
        const fetchTranslations = async () => {
          if (selectedPost) {
            const translatedMessage = await translateDynamicText(selectedPost.content);
            setTranslatedText(translatedMessage); // Store the translated text
          }
        };
    
        fetchTranslations();
      }, [selectedPost, translateDynamicText]);
  
      useEffect(() => {
        const fetchTranslationsForMessages = async () => {
          const translatedMessages = await Promise.all(
            messages.map(async (message) => {
              const translatedMessage = await translateDynamicText(message.content);
              return { ...message, content: translatedMessage };
            })
          );
          setTranslatedMessages(translatedMessages);
        };
    
        if (messages.length > 0) {
          fetchTranslationsForMessages();
        }
      }, [messages, translateDynamicText]);

      useEffect(() => {
        const fetchNeighbours = async () => {
      
              try {
                const res = await axios.get(`${baseURL}/api/neighbours/`, {
                  headers: {
                    'Authorization': `Bearer ${token.access}`
                  }
                });
      
                const allNeighbours = res.data;
                setNeighbours(allNeighbours); // <-- Save all neighbours
    
                const myNeighbour = allNeighbours.find(n => n.user === decodedUser.user_id);
                setNeighbour(myNeighbour || null); // <-- Save your own neighbour separately
                
              } catch (error) {
                console.error("Failed to fetch neighbours:", error);
              }
            
          
        };
      
        fetchNeighbours();
      }, []);

  return (
    <div className="flex flex-col w-full h-full gap-4">
      <GreetingsCard 
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              handleSearchChange={handleSearchChange}
              newsArticle={newsArticle}
              showForm={showForm}
              showCommentForm={showCommentForm}
              selectedPost={selectedPost}
              setShowForm={setShowForm}
              setShowCommentForm={setShowCommentForm}
              setSelectedPost={setSelectedPost}
              postUserData={postUserData}
              postData={postData}
              setPostData={setPostData}
              setPostUserData={setPostUserData}
              setPostNeighbourData={setPostNeighbourData}
              neighbours={neighbours}
              users={users}
              messages={messages}
              commentingOn={commentingOn}
              setCommentingOn={setCommentingOn}
              comments={comments}
              handleExpandPost={handleExpandPost}
              handleViewNewsArticle={handleViewNewsArticle}
              articleViewModal={articleViewModal}
              setArticleViewModal={setArticleViewModal}
              neighbour={neighbour}
              setNeighbour={setNeighbour}
              translations={translations}
              decodedUser={decodedUser}
            />
      <div className='flex w-full'>
      {/* Left Column: Post List */}
      <div className="w-2/3 h-[460px] bg-white shadow-md rounded-lg overflow-y-auto max-h-[80vh]">
        {!selectedPost && !showForm && (
          <div>
          {Array.isArray(filteredMessages) && filteredMessages.length > 0 ? (
  [...filteredMessages]
    .sort((a, b) => new Date(b?.created_date || 0) - new Date(a?.created_date || 0))
    .map((message) => {
      if (!message) return null;

      const neighbourData = neighbours.find(n => n.neighbour_id === message.neighbour);
      const userData = neighbourData ? users[neighbourData.user] : null;

      return (
                  <div
                    key={message.message_id}
                    className="relative bg-gray-50 p-4 rounded-lg shadow cursor-pointer hover:bg-gray-200"
                    onClick={() => {
                      setSelectedPost(message);
                      setShowForm(false);
                      setPostUserData(userData);
                      setPostNeighbourData(neighbourData);
                      setPostData(message);
                      handleExpandPost(message);
                    }}
                  >
                    {/* ⋯ Dropdown */}
                    <div className="absolute top-2 right-2 z-20">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleDropdown(message.message_id);
                        }}
                        className="text-xl text-gray-500 hover:text-black"
                      >
                        ⋯
                      </button>

                      {dropdownOpenId === message.message_id && (
                        <div className="absolute right-0 mt-2 bg-white border rounded shadow z-30">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(message.message_id);
                            }}
                            className="block px-4 py-2 text-red-500 hover:bg-gray-100 text-sm w-full text-left"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-3">
                      {neighbourData?.profilePicture ? (
                        <img 
                          src={`data:image/jpeg;base64,${neighbourData.profilePicture}`} 
                          alt="Profile" 
                          className="w-10 h-10 rounded-full object-cover" 
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                          <FaUser className="text-gray-600 text-xl" />
                        </div>
                      )}
                      <div className="flex flex-col">
                        <h3 className="font-bold">
                          {userData ? `${userData.first_name} ${userData.last_name}` : "Unknown User"}
                        </h3>
                        <p className="text-gray-500 text-sm">{message?.created_date ? moment(message.created_date).calendar() : ""}</p>
                      </div>
                    </div>
                    <p className="mt-2">{message.content}</p>
                    <div className="flex justify-between text-gray-600 mt-3">
                      <button
                        className="flex items-center space-x-1 hover:text-red-500"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewNewsArticle(message.message_id);
                        }}
                      >
                        <FaBook />
                      </button>
                      <button
                        className="flex items-center space-x-1 hover:text-blue-500"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowCommentForm(true);
                          setCommentingOn(message.message_id);
                        }}
                      >
                        <FaComment />
                      </button>
                      <button className="flex items-center space-x-1 hover:text-green-500">
                        <FaRetweet />
                      </button>
                    </div>
                  </div>
                );
    })
) : (
  <div className="p-4 text-center text-gray-500">
    No posts available.
  </div>
)}
          </div>
        )}

        {/* Post Details */}
        {selectedPost && !showForm && postData && (
          <div className="bg-white p-4 rounded-lg shadow-md text-black">
            <button
              onClick={() => {
                setSelectedPost(null);
                setComments([]);
              }}
              className="text-gray-500 hover:text-sky-500 transition-colors duration-200 cursor-pointer text-sm mb-2"
            aria-label="Close form"
>
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    className="h-6 w-6" 
    viewBox="0 0 20 20" 
    fill="currentColor"
  >
    <path 
      fillRule="evenodd" 
      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" 
      clipRule="evenodd" 
    />
  </svg>
            </button>

            <div className="relative flex justify-between items-center mb-3">
              <div className="flex items-center space-x-3">
                {postNeighbourData?.profilePicture ? (
                          <img 
                            src={`data:image/jpeg;base64,${postNeighbourData.profilePicture}`} 
                            alt="Profile" 
                            className="w-10 h-10 rounded-full object-cover" 
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                            <FaUser className="text-gray-600 text-xl" />
                          </div>
                        )}
                <div>
                  <h3 className="font-bold">
                    {postUserData ? `${postUserData.first_name} ${postUserData.last_name}` : "Unknown User"}
                  </h3>
                  <p className="text-gray-500 text-sm">{postData?.created_date ? moment(postData.created_date).calendar() : ""}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 relative">
                {/* Status Badge */}
                <div className="bg-gray-200 px-3 py-1 rounded-lg">
                  <span
                    className={
                      postData?.status || "Unknown" === "Unverified"
                        ? "text-red-500"
                        : postData?.status || "Unknown" === "Verified"
                        ? "text-green-500"
                        : "text-gray-700"
                    }
                  >
                    {postData?.status || "Unknown"}
                  </span>
                </div>

                {/* Ellipsis Button */}
                <div className="relative">
                  <button
                    onClick={() => toggleDropdown(selectedPost?.message_id || 'Unknown')}
                    className="text-xl text-gray-500 hover:text-black"
                  >
                    ⋯
                  </button>
                  {dropdownOpenId === selectedPost?.message_id && (
                    <div className="absolute right-0 mt-2 bg-white border rounded shadow z-30">
                      <button
                        onClick={() => handleDelete(selectedPost?.message_id || 'Unknown')}
                        className="block px-4 py-2 text-red-500 hover:bg-gray-100 text-sm w-full text-left"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
            </div>

            </div>

            <p>{translatedText || postData?.content || "Unknown"}</p>

            <div className="flex justify-between text-gray-600 mt-3">
              <button
                className="flex items-center space-x-1 hover:text-red-500"
                onClick={(e) => {
                  e.stopPropagation();
                  handleViewNewsArticle(selectedPost?.message_id || 'Unknown');
                }}
              >
                <FaBook />
              </button>
              <button
                className="flex items-center space-x-1 hover:text-blue-500"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowCommentForm(true);
                  setCommentingOn(selectedPost?.message_id || 'Unknown');
                }}
              >
                <FaComment /> <span>{comments.length}</span>
              </button>
              <button className="flex items-center space-x-1 hover:text-green-500">
                <FaRetweet /> <span>{selectedPost?.retweets || 'Unknown'}</span>
              </button>
            </div>

            <div className="mt-4">
              <h3 className="font-bold text-lg">Comments</h3>
              {comments.length > 0 ? (
                <div className="space-y-2 mt-2">
                  {comments.map((comment) => (
                    <div key={comment.response_id} className="bg-gray-100 p-3 rounded-lg">
                      <h4 className="font-bold">{comment.commenterName}</h4>
                      <p>{comment.content}</p>
                      <p className="text-gray-500 text-sm">{moment(comment.created_date).fromNow()}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 mt-2">No comments yet.</p>
              )}
            </div>
          </div>
        )}
        
        </div>
        {/* News Articles Card */}
        <div className="w-1/3 h-[460px] bg-white shadow-md rounded-lg p-4 overflow-y-auto max-h-[80vh]">
          <h2 className="text-xl font-semibold mb-4">Recent News Articles</h2>
          <div className="space-y-3">
            {newsArticles && newsArticles.length > 0 && neighbours.length > 0 ?  (
              newsArticles
                .filter(article => {
                  const relatedMessage = messages.find(msg => msg.message_id === article.message);
                  const neighbour = relatedMessage && neighbours.find(n => n.neighbour_id === relatedMessage.neighbour);
                  return neighbour && neighbour.user === decodedUser.user_id;
                })
                .sort((a, b) => new Date(b.created_date) - new Date(a.created_date)) // Latest first
                .slice(0, 10) // Limit to 10 recent articles
                .map((article) => (
                  <div
                    key={article.article_id}
                    className="p-3 bg-gray-50 rounded shadow hover:bg-gray-100 cursor-pointer"
                    onClick={() => handleViewNewsArticle(article.message)} // Reuse your modal handler
                  >
                    <h3 className="font-bold text-sm">{article.title || "Untitled Article"}</h3>
                    <p className="text-gray-600 text-xs">
                      Published {moment(article.created_date).fromNow()}
                    </p>
                  </div>
                ))
            ) : (
              <p className="text-sm text-gray-500">No recent news articles available.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Client_Profile;

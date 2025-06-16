import React, { useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import { FaHeart, FaRetweet, FaComment, FaBook } from 'react-icons/fa';
import axios from "axios";
import moment from 'moment';
import swal from 'sweetalert2';
import { useLanguage } from "../../context/LanguageContext";
import GreetingsCard from "../../components/GreetingsCard";
import { usePost } from "../../context/PostContext";
import {baseURL, WSURL} from "../../lib/useApi";
import { useWebSocket } from "../../hooks/useWebSockets";
import { FaUser } from 'react-icons/fa';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const Client_Dashboard = () => {
  useDocumentTitle('Neighbour Dashboard');
  // State to track the selected post and whether to show the form
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [commentingOn, setCommentingOn] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [neighbours, setNeighbours] = useState([]);
  const [neighbour, setNeighbour] = useState();
  const [decodedUser, setDecodedUser] = useState();
  const [users, setUsers] = useState([]);
  const [postUserData, setPostUserData] = useState();
  const [postNeighbourData, setPostNeighbourData] = useState();
  const [status, setStatus] = useState();
  const [postData, setPostData] = useState();
  const [comments, setComments] = useState([]);
  const [newsArticle, setNewsArticle] = useState();
  const [newsArticles, setNewsArticles] = useState([]);
  const [articleViewModal, setArticleViewModal] = useState(false);
  const [dayOfWeek, setDayOfWeek] = useState('');
  const [translatedText, setTranslatedText] = useState("");
  const [translatedMessages, setTranslatedMessages] = useState([]);
  const tokenString = localStorage.getItem('authTokens');
  const { translations, translateDynamicText, setLanguage } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const { showForm, setShowForm, selectedPost, setSelectedPost } = usePost();
  const [selectedTopic, setSelectedTopic] = useState("");
  const [isComment, setIsComment] = useState(false)
  const [postStatusFilter, setPostStatusFilter] = useState('all');
  const [unreadArticles, setUnreadArticles] = useState({});
  const [geocodeLocation, setGeocodeLocation] = useState({});
  const [areaFilter, setAreaFilter] = useState('all');

  const handleSearchChange = (e) => setSearchQuery(e.target.value);
  const { messages: livePostMessages, isConnected: postConnected, sendMessage: sendPostMessage } = useWebSocket(`${WSURL}/posts/`);
  const { messages: liveArticleMessages, isConnected: articleConnected, sendMessage: sendArticleMessage } = useWebSocket(`${WSURL}/articles/${selectedPost?.message_id}/`);

  // Update the filteredMessages logic
const filteredMessages = translatedMessages
  .filter((message) => {
    // First filter by status
    if (postStatusFilter === 'all') return true;
    if (postStatusFilter === 'unverified') return message.status === 'Unverified';
    if (postStatusFilter === 'verified') return message.status === 'Verified';
    if (postStatusFilter === 'pending') return message.status === 'Pending';
    return true;
  })
  .filter((message) => {
  // Then filter by area
  if (areaFilter === 'all') return true;
  if (!message.latitude || !message.longitude) return false;
  

  // Get the city name from your geocodeLocation object
  const city = geocodeLocation[message.message_id]?.city || 'Unknown';
  // Compare the city name with the areaFilter
  return city === areaFilter;
})
  .filter((message) => {
    // Then filter by search query and topic
    const neighbourData = neighbours.find(n => n.neighbour_id === message.neighbour);
    const userData = neighbourData ? users[neighbourData.user] : null;

    const fullName = userData ? `${userData.first_name} ${userData.last_name}`.toLowerCase() : "";
    const messageText = message.content?.toLowerCase() || "";
    const query = searchQuery.toLowerCase();

    const matchesSearch = fullName.includes(query) || messageText.includes(query);
    const matchesTopic = !selectedTopic || messageText.includes(selectedTopic.toLowerCase());

    return matchesSearch && matchesTopic;
  });

  useEffect(() => {
  if (!livePostMessages || livePostMessages.length === 0) return;

  const newMessages = livePostMessages.filter(msg => msg.message_id);

  newMessages.forEach(msg => {
    const alreadyExists = translatedMessages.some(
      m => m.message_id === msg.message_id
    );

    if (!alreadyExists) {
      translateDynamicText(msg.content).then(translated => {
        setTranslatedMessages(prev => [
          ...prev,
          { ...msg, content: translated }
        ]);
      });
    }
  });
}, [livePostMessages, translatedMessages, translateDynamicText]);



useEffect(() => {
    if (!liveArticleMessages?.length) return;

    const processNewArticles = async () => {
      const newArticles = liveArticleMessages
        .filter(msg => msg.article && !newsArticles?.some(a => a.article_id === msg.article.article_id))
        .map(msg => msg.article);

      if (newArticles.length > 0) {
        // Update unread state
        const newUnreads = {...unreadArticles};
        newArticles.forEach(article => {
          if (article.message) {
            newUnreads[article.message] = true;
          }
        });
        setUnreadArticles(newUnreads);

        // Update articles state
        setNewsArticles(prev => [...(prev || []), ...newArticles]);

        // Auto-show relevant article if viewing its post
        if (selectedPost) {
          const relevantArticle = newArticles.find(
            article => article.message === selectedPost.message_id
          );
          
          if (relevantArticle) {
            setNewsArticle(relevantArticle);
            setArticleViewModal(true);
            setUnreadArticles(prev => ({...prev, [relevantArticle.message]: false}));
          }
        }
      }
    };

    processNewArticles();
  }, [liveArticleMessages, selectedPost, newsArticles, unreadArticles]);

  
  useEffect(() => {
    const fetchNeighbours = async () => {
      if (tokenString) {
        const tokens = JSON.parse(tokenString);
        if (tokens.access) {
          const decoded = jwtDecode(tokens.access);
          setDecodedUser(decoded);
  
          try {
            const res = await axios.get(`${baseURL}/api/neighbours/`, {
              headers: {
                'Authorization': `Bearer ${tokens.access}`
              }
            });
  
            const allNeighbours = res.data;
            setNeighbours(allNeighbours); // <-- Save all neighbours

            const myNeighbour = allNeighbours.find(n => n.user === decoded.user_id);
            setNeighbour(myNeighbour || null); // <-- Save your own neighbour separately

            setLanguage(myNeighbour.language)
          } catch (error) {
            console.error("Failed to fetch neighbours:", error);
          }
        }
      }
    };
  
    fetchNeighbours();
  }, [tokenString]);

  useEffect(() => {
    const fetchData = async () => {
      if (tokenString && decodedUser) {
        const tokens = JSON.parse(tokenString);
        try {
          const [neighbourResponse, messageResponse, userResponse, articleResponse] = await Promise.all([
            axios.get(`${baseURL}/api/neighbours/`, {
              headers: { Authorization: `Bearer ${tokens.access}` }
            }),
            axios.get(`${baseURL}/api/messages/`, {
              headers: { Authorization: `Bearer ${tokens.access}` }
            }),
            axios.get(`${baseURL}/api/users/`, {
              headers: { Authorization: `Bearer ${tokens.access}` }
            }),
            axios.get(`${baseURL}/api/newsarticles/`, {
              headers: { Authorization: `Bearer ${tokens.access}` }
            }),
          ]);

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

          if (Array.isArray(articleResponse.data)) {
            setNewsArticles(articleResponse.data);
          }
        } catch (error) {
          console.error("Error fetching data:", error);
        }
        setLoading(false);
      }
    };
  
    fetchData();
  }, [tokenString, decodedUser]);

  useEffect(() => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDay = new Date().getDay();
    setDayOfWeek(days[currentDay]);
  }, []);
  
  const handleExpandPost = async (message) => {
    setSelectedPost(message);
    setShowForm(false);
  
    const tokens = JSON.parse(tokenString);
    try {
      const response = await axios.get(`${baseURL}/api/userresponses/`, {
        headers: { Authorization: `Bearer ${tokens.access}` },
      });
  
      if (Array.isArray(response.data)) {
        const filteredComments = response.data
          .filter(comment => comment.message === message.message_id)
          .map(comment => {
            // Find the neighbour linked to this comment
            const neighbourData = neighbours.find(n => n.neighbour_id === comment.neighbour);
            
            // Find the user linked to the neighbour
            const userData = neighbourData ? users[neighbourData.user] : null;
  
            return {
              ...comment,
              commenterName: userData ? `${userData.first_name} ${userData.last_name}` : "Unknown User",
            };
          });
  
        setComments(filteredComments);
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
      setComments([]); // Reset comments if there's an error
    }
  };
  
  const handleViewArticle = (messageId) => {
  // Mark as read when viewing
  setUnreadArticles(prev => ({...prev, [messageId]: false}));
  
  const latestArticle = newsArticles
    .filter((r) => r.message === messageId)
    .reduce((latest, current) => 
      !latest || new Date(current.created_date) > new Date(latest.created_date) ? current : latest,
      null
    );

  if (latestArticle) {
    setNewsArticle(latestArticle);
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

    const getTrendingTopics = (messages, topN = 5) => {
      const stopWords = new Set([
        "the", "is", "and", "to", "in", "of", "a", "on", "for", "with", "at", "by", "an", "this", "that", "it", "from", "as", "be", "are"
      ]);
      
      const wordCount = {};
    
      messages.forEach(msg => {
        if (!msg.content) return;  // skip this message if no text_input

const words = msg.content.toLowerCase().match(/\b\w+\b/g);

        if (words) {
          words.forEach(word => {
            if (!stopWords.has(word)) {
              wordCount[word] = (wordCount[word] || 0) + 1;
            }
          });
        }
      });
    
      const sortedWords = Object.entries(wordCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, topN);
    
      return sortedWords.map(([word, count]) => word);
    };
    
    const trendingTopics = getTrendingTopics(messages);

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
        const fetchAllLocations = async () => {
          const tokens = JSON.parse(tokenString);
          const locationMap = {};
      
          await Promise.all(
            messages.map(async (message) => {
              if (message.latitude && message.longitude) {
                try {
                  const response = await axios.get(
                    `${baseURL}/api/get-location/?lat=${message.latitude}&lon=${message.longitude}`,
                    {
                      headers: {
                        Authorization: `Bearer ${tokens.access}`,
                      },
                    }
                  );
      
                  if (response.status === 200 && response.data) {
                    locationMap[message.message_id] = response.data;
                  } else {
                    locationMap[message.message_id] = {
                      suburb: "Unknown",
                      city: "Unknown",
                    };
                  }
                } catch (error) {
                  console.error("Error fetching location for message ID", message.message_id, error);
                  locationMap[message.message_id] = {
                    suburb: "Error",
                    city: "Fetching failed",
                  };
                }
              }
            })
          );
      console.log('locationMap:', locationMap)
          setGeocodeLocation(locationMap);
        };
      
        if (messages.length > 0 && tokenString) {
          fetchAllLocations();
        }
      }, [messages, tokenString]);
  return (
    <div className="flex flex-col w-full h-full gap-4">
      {/* Greetings Card at the top */}
      <GreetingsCard 
        geocodeLocation={geocodeLocation}
        setGeocodeLocation={setGeocodeLocation}
        areaFilter={areaFilter}
        setAreaFilter={setAreaFilter}
        filteredMessages={filteredMessages}
        postStatusFilter={postStatusFilter}
        setPostStatusFilter={setPostStatusFilter}
        newsArticles={newsArticles}
        setNewsArticles={setNewsArticles}
        setNewsArticle={setNewsArticle}
        status={status}
        setStatus={setStatus}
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
        articleViewModal={articleViewModal}
        setArticleViewModal={setArticleViewModal}
        neighbour={neighbour}
        translations={translations}
        decodedUser={decodedUser}
      />

    <div className='flex w-full'>
      {/* Left Column: Post List */}
      <div className="w-2/3 h-[460px] bg-white shadow-md rounded-lg overflow-y-auto max-h-[80vh]">

        {!selectedPost && !showForm && (
          <div className="">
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
          className="bg-gray-50 p-4 rounded-lg shadow cursor-pointer hover:bg-gray-200"
          onClick={() => {
            setSelectedPost(message);
            setShowForm(false);
            setPostUserData(userData);
            setPostNeighbourData(neighbourData);
            setPostData(message);
            handleExpandPost(message);
          }}
        >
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
            <div className='flex space-x-3'>
              <h3 className="font-bold">
                {userData ? `${userData.first_name} ${userData.last_name}` : "Unknown User"}
              </h3>
              <p className="text-gray-500 text-sm">
                {message?.created_date ? moment(message.created_date).calendar() : ""}
              </p>
            </div>
          </div>
          <p className="mt-2">{message.content}</p>
        </div>
      );
    })
) : (
  <div className="text-gray-500 italic text-center p-4">
    {translations?.noPostsAvailable || "No posts available."}
  </div>
)}

            </div>
        )}

        {selectedPost && !showForm && (
          <div className="bg-white p-4 rounded-lg shadow-md text-black mt-4">
            <button 
              onClick={() => { setSelectedPost(null); setComments([]); }} 
              className="text-gray-500 text-sm mb-2 hover:text-sky-500 cursor-pointer transition-colors duration-200"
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
            <div className="flex justify-between items-center">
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
                  <h3 className="font-bold">{postUserData ? `${postUserData.first_name} ${postUserData.last_name}` : "Unknown User"}</h3>
                  <p className="text-gray-500 text-sm">
                    {postData?.created_date ? moment(postData.created_date).calendar() : ""}
                  </p>
                </div>
              </div>

              <div className="bg-gray-200 px-3 py-1 rounded-lg">
                <label className={
                  postData?.status || "Unknown" === "Unverified" ? "text-red-500" :
                  postData?.status || "Unknown" === "Verified" ? "text-green-500" :
                  "text-gray-700"
                }>
                  {postData?.status || "Unknown"}
                </label>
              </div>
            </div>

            <p className="mt-2">{translatedText || postData?.content || "Unknown"}</p>
            <div className="flex justify-between text-gray-600 mt-3">
              <button 
                className="cursor-pointer flex items-center space-x-1 hover:text-red-500 relative"
                onClick={(e) => { 
                  e.stopPropagation();
                  handleViewArticle(selectedPost?.message_id || 'Unknown');
                  setStatus(selectedPost?.status)
                }}
              >
                <FaBook />
                {unreadArticles[selectedPost?.message_id] && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    1
                  </span>
                )}
              </button>
              <button 
                className="cursor-pointer flex items-center space-x-1 hover:text-blue-500"
                onClick={(e) => { 
                  e.stopPropagation();
                  setShowCommentForm(true);
                  setCommentingOn(selectedPost?.message_id);
                  setIsComment(true)
                }}
              >
                <FaComment /> <span>{comments.length}</span>
              </button>
              <button className="cursor-pointer flex items-center space-x-1 hover:text-green-500">
                <FaRetweet /> <span>{selectedPost.retweets}</span>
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
                <p className="text-gray-500 mt-2">{translations.noCommentsYet}.</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Trending News */}
      <div className="w-1/3 bg-white shadow-md rounded-lg p-4 h-fit overflow-y-auto">

        {selectedTopic && (
  <button
    onClick={() => setSelectedTopic("")}
    className="text-gray-500 hover:text-sky-500 transition-colors duration-200 cursor-pointer"
    aria-label="Clear filter"
  >
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      className="h-5 w-5" 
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
)}


        <h2 className="text-xl font-bold mb-4">{translations.trendingNews}</h2>
        <ul className="rounded-lg overflow-hidden">
        {trendingTopics.length > 0 ? (
          trendingTopics.map((topic, idx) => (
            <li
              key={idx}
              onClick={() => setSelectedTopic(topic)}
              className={`px-3 py-2 text-gray-700 hover:bg-gray-200 cursor-pointer ${
                selectedTopic === topic ? "font-bold text-blue-600 bg-gray-300" : ""
              }`}
            >
              🔥 {topic.charAt(0).toUpperCase() + topic.slice(1)}
            </li>
          ))
        ) : (
          <li className="text-gray-500 italic">No trending topics yet</li>
        )}

        </ul>
      </div>

    </div>
  </div>
  );
};

export default Client_Dashboard;

import React, { useState, useEffect, useRef } from 'react';
import CryptoJS from 'crypto-js';

// Fonctions de chiffrement/déchiffrement
const encryptMessage = (message, secretKey) => {
  try {
    const encrypted = CryptoJS.AES.encrypt(message, secretKey).toString();
    return encrypted;
  } catch (error) {
    console.error('Encryption error:', error);
    return null;
  }
};

const decryptMessage = (encryptedMessage, secretKey) => {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedMessage, secretKey);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    return null;
  }
};

function ChatArea({ user, selectedUser, socket, onClose, onMessageSent }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [typing, setTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [encryptMode, setEncryptMode] = useState(false); // Mode chiffrement
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  
  // Clé secrète pour le chiffrement (dans un vrai projet, à échanger sécurisé)
  const SECRET_KEY = 'ma-clé-secrète-pour-le-chiffrement-2024';

  useEffect(() => {
    loadMessages();
  }, [selectedUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!socket) return;

    socket.on('message-sent', (message) => {
      if (message.receiver_id === selectedUser.id || message.sender_id === selectedUser.id) {
        // Déchiffrer le message si nécessaire
        let finalMessage = { ...message };
        if (message.is_encrypted) {
          const decrypted = decryptMessage(message.message, SECRET_KEY);
          finalMessage.message = decrypted || '[Message chiffré - impossible à déchiffrer]';
        }
        setMessages(prev => [...prev, finalMessage]);
        onMessageSent();
      }
    });

    socket.on('user-typing', (data) => {
      if (data.userId === selectedUser.id) {
        setOtherUserTyping(true);
      }
    });

    socket.on('user-stop-typing', (data) => {
      if (data.userId === selectedUser.id) {
        setOtherUserTyping(false);
      }
    });

    return () => {
      socket.off('message-sent');
      socket.off('user-typing');
      socket.off('user-stop-typing');
    };
  }, [socket, selectedUser]);

  const loadMessages = async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await fetch(`http://localhost:5000/api/messages/${selectedUser.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      
      // Déchiffrer les messages chiffrés
      const decryptedMessages = data.map(msg => {
        if (msg.is_encrypted) {
          const decrypted = decryptMessage(msg.message, SECRET_KEY);
          return { ...msg, message: decrypted || '[Message chiffré]' };
        }
        return msg;
      });
      
      setMessages(decryptedMessages);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;

    let finalMessage = newMessage;
    let isEncrypted = false;

    // Chiffrer le message si le mode est activé
    if (encryptMode) {
      finalMessage = encryptMessage(newMessage, SECRET_KEY);
      if (finalMessage) {
        isEncrypted = true;
      } else {
        alert('Erreur de chiffrement');
        return;
      }
    }

    socket.emit('private-message', {
      receiverId: selectedUser.id,
      message: finalMessage,
      isEncrypted: isEncrypted
    });

    setNewMessage('');
    handleStopTyping();
  };

  const handleTyping = () => {
    if (!typing) {
      setTyping(true);
      socket.emit('typing', { receiverId: selectedUser.id });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      handleStopTyping();
    }, 1000);
  };

  const handleStopTyping = () => {
    if (typing) {
      setTyping(false);
      socket.emit('stop-typing', { receiverId: selectedUser.id });
    }
  };

  return (
    <div className="chat-window">
      <div className="chat-window-header">
        <div className="chat-user-info">
          <img src={selectedUser.avatar} alt={selectedUser.username} className="avatar" />
          <div>
            <h3>{selectedUser.username}</h3>
            {encryptMode && (
              <span className="encryption-badge">🔒 Chiffré</span>
            )}
          </div>
        </div>
        
        <div className="header-buttons">
          {/* Bouton pour activer/désactiver le chiffrement */}
          <button 
            onClick={() => setEncryptMode(!encryptMode)} 
            className={`encrypt-toggle ${encryptMode ? 'active' : ''}`}
            title={encryptMode ? "Désactiver le chiffrement" : "Activer le chiffrement"}
          >
            {encryptMode ? '🔒' : '🔓'}
          </button>
          
          <button onClick={onClose} className="close-chat-btn">×</button>
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`message ${msg.sender_id === user.id ? 'sent' : 'received'}`}
          >
            <div className="message-text">
              {msg.message}
              {msg.is_encrypted && (
                <span className="encrypted-badge" title="Message chiffré">🔒</span>
              )}
            </div>
            <div className="message-time">
              {new Date(msg.created_at).toLocaleTimeString()}
            </div>
          </div>
        ))}
        {otherUserTyping && (
          <div className="typing-indicator">
            {selectedUser.username} is typing...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-form" onSubmit={handleSendMessage}>
        <input
          type="text"
          placeholder={encryptMode ? "✏️ Message chiffré..." : "✏️ Message clair..."}
          value={newMessage}
          onChange={(e) => {
            setNewMessage(e.target.value);
            handleTyping();
          }}
        />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}

export default ChatArea;
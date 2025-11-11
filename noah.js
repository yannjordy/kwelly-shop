  // Configuration du chatbot
        const chatButton = document.getElementById('chatButton');
        const chatWindow = document.getElementById('chatWindow');
        const closeChat = document.getElementById('closeChat');
        const chatMessages = document.getElementById('chatMessages');
        const messageInput = document.getElementById('messageInput');
        const sendButton = document.getElementById('sendButton');
        const notificationBadge = document.getElementById('notificationBadge');

        let conversationHistory = [];

        // Base de connaissances Noah
        const knowledgeBase = {
            greetings: ['bonjour', 'salut', 'hey', 'hello', 'bonsoir', 'coucou'],
            
            responses: {
                welcome: {
                    text: "👋 Bonjour ! Je suis Noah, votre assistant Kwelly. Je suis là pour vous aider à comprendre comment fonctionne Kwelly et comment gagner de l'argent avec vos produits digitaux !",
                    quickReplies: [
                        "Comment ça marche ?",
                        "Comment gagner de l'argent ?",
                        "Les commissions"
                    ]
                },
                
                howItWorks: {
                    text: "🚀 Kwelly est une plateforme simple :\n\n✅ Créez votre boutique en ligne\n✅ Ajoutez vos produits digitaux (ebooks, formations, templates...)\n✅ Partagez votre lien unique\n✅ Recevez vos paiements automatiquement\n\nTout est automatisé ! Les clients achètent, reçoivent leurs fichiers instantanément, et vous êtes payé.",
                    quickReplies: [
                        "Quels produits vendre ?",
                        "Les paiements",
                        "Créer ma boutique"
                    ]
                },
                
                earning: {
                    text: "💰 Gagner de l'argent avec Kwelly :\n\n1️⃣ Vendez VOS produits digitaux (100% de contrôle)\n2️⃣ Utilisez la Marketplace (vendez des produits d'autres créateurs)\n3️⃣ Créez des sites web pour vos clients\n\n📊 Vous gardez 90% de chaque vente (commission Kwelly : 10%)\n💵 Retraits disponibles 24-48h après la vente",
                    quickReplies: [
                        "La Marketplace",
                        "Les retraits",
                        "Calculer mes revenus"
                    ]
                },
                
                commission: {
                    text: "💳 Commission Kwelly : 10% par vente\n\nExemple :\n• Votre produit : 10,000 FCFA\n• Commission : 1,000 FCFA\n• Vous recevez : 9,000 FCFA\n\n✨ Cette commission couvre :\n- L'hébergement de vos fichiers\n- Les paiements sécurisés\n- Le support client\n- Les mises à jour de la plateforme",
                    quickReplies: [
                        "Méthodes de retrait",
                        "Délais de paiement",
                        "Créer un produit"
                    ]
                },
                
                products: {
                    text: "📦 Produits que vous pouvez vendre :\n\n📚 E-books et guides\n🎓 Formations en ligne\n🎨 Templates et designs\n💻 Logiciels et outils\n🎵 Musique et audio\n🎬 Vidéos et cours\n📊 Tableurs et documents\n\nTout produit numérique que vous créez !",
                    quickReplies: [
                        "Ajouter un produit",
                        "Prix recommandés",
                        "Marketplace"
                    ]
                },
                
                marketplace: {
                    text: "🏪 La Marketplace Kwelly :\n\nVendez des produits d'AUTRES créateurs et gagnez une commission !\n\n💡 Comment ça marche :\n1. Parcourez les produits disponibles\n2. Ajoutez-les à votre boutique\n3. Définissez votre commission (en plus des 10% Kwelly)\n4. Vendez et gagnez !\n\n🎯 Le créateur original gère le fichier, vous gérez la vente.",
                    quickReplies: [
                        "Voir la Marketplace",
                        "Commission Marketplace",
                        "Mes revenus"
                    ]
                },
                
                withdrawal: {
                    text: "💸 Retrait de vos revenus :\n\n📱 Méthodes disponibles :\n• Orange Money\n• MTN Mobile Money\n• Virement bancaire\n\n⏱️ Délais : 24-48h ouvrables\n💵 Minimum : 1,000 FCFA\n✅ Aucun frais de retrait supplémentaire",
                    quickReplies: [
                        "Faire un retrait",
                        "Historique des retraits",
                        "Mes revenus"
                    ]
                },
                
                website: {
                    text: "🌐 Sites web avec Kwelly :\n\nCréez des sites vitrines ou e-commerce pour vos clients !\n\n✨ Fonctionnalités :\n• Templates modernes\n• Responsive design\n• Paiements intégrés\n• Gestion simplifiée\n\n💰 Service additionnel pour augmenter vos revenus !",
                    quickReplies: [
                        "Créer un site",
                        "Tarifs sites web",
                        "Exemples"
                    ]
                },
                
                support: {
                    text: "🆘 Besoin d'aide ?\n\n📧 Email : support@kwelly.com\n💬 Chat en direct (bientôt)\n📱 WhatsApp : +237 6XX XX XX XX\n\n📚 Ressources :\n• Centre d'aide\n• Tutoriels vidéo\n• Documentation\n• Communauté",
                    quickReplies: [
                        "Tutoriels vidéo",
                        "Rejoindre la communauté",
                        "FAQ"
                    ]
                }
            }
        };

        // Initialisation
        function init() {
            displayMessage('assistant', knowledgeBase.responses.welcome.text, knowledgeBase.responses.welcome.quickReplies);
            
            // Afficher notification après 3 secondes
            setTimeout(() => {
                if (!chatWindow.classList.contains('show')) {
                    notificationBadge.classList.add('show');
                }
            }, 3000);
        }

        // Toggle chat
        chatButton.addEventListener('click', () => {
            chatWindow.classList.toggle('show');
            chatButton.classList.toggle('active');
            notificationBadge.classList.remove('show');
            
            if (chatWindow.classList.contains('show')) {
                messageInput.focus();
                scrollToBottom();
            }
        });

        closeChat.addEventListener('click', () => {
            chatWindow.classList.remove('show');
            chatButton.classList.remove('active');
        });

        // Envoyer message
        function sendMessage() {
            const message = messageInput.value.trim();
            if (!message) return;

            // Afficher message utilisateur
            displayMessage('user', message);
            messageInput.value = '';

            // Réponse de Noah
            setTimeout(() => {
                showTypingIndicator();
                setTimeout(() => {
                    hideTypingIndicator();
                    const response = getResponse(message);
                    displayMessage('assistant', response.text, response.quickReplies);
                }, 1500);
            }, 500);
        }

        sendButton.addEventListener('click', sendMessage);
        messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage();
        });

        // Afficher message
        function displayMessage(type, text, quickReplies = []) {
            const messageDiv = document.createElement('div');
            messageDiv.className = `message ${type}`;
            
            const now = new Date();
            const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

            messageDiv.innerHTML = `
                ${type === 'assistant' ? '<div class="message-avatar">🤖</div>' : ''}
                ${type === 'user' ? '<div class="message-avatar">👤</div>' : ''}
                <div class="message-content">
                    <div class="message-bubble">${text.replace(/\n/g, '<br>')}</div>
                    <div class="message-time">${time}</div>
                    ${quickReplies.length > 0 ? `
                        <div class="quick-replies">
                            ${quickReplies.map(reply => `
                                <button class="quick-reply-btn" onclick="handleQuickReply('${reply}')">${reply}</button>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
            `;

            chatMessages.appendChild(messageDiv);
            scrollToBottom();
            
            conversationHistory.push({ type, text, time });
        }

        // Indicateur de frappe
        function showTypingIndicator() {
            const typingDiv = document.createElement('div');
            typingDiv.className = 'message assistant';
            typingDiv.id = 'typingIndicator';
            typingDiv.innerHTML = `
                <div class="message-avatar">🤖</div>
                <div class="message-content">
                    <div class="typing-indicator">
                        <div class="typing-dot"></div>
                        <div class="typing-dot"></div>
                        <div class="typing-dot"></div>
                    </div>
                </div>
            `;
            chatMessages.appendChild(typingDiv);
            scrollToBottom();
        }

        function hideTypingIndicator() {
            const indicator = document.getElementById('typingIndicator');
            if (indicator) indicator.remove();
        }

        // Réponses intelligentes
        function getResponse(message) {
            const msg = message.toLowerCase();

            // Salutations
            if (knowledgeBase.greetings.some(greeting => msg.includes(greeting))) {
                return knowledgeBase.responses.welcome;
            }

            // Comment ça marche
            if (msg.includes('comment') && (msg.includes('marche') || msg.includes('fonctionne'))) {
                return knowledgeBase.responses.howItWorks;
            }

            // Gagner de l'argent
            if (msg.includes('gagner') || msg.includes('argent') || msg.includes('revenu')) {
                return knowledgeBase.responses.earning;
            }

            // Commission
            if (msg.includes('commission') || msg.includes('frais') || msg.includes('pourcentage')) {
                return knowledgeBase.responses.commission;
            }

            // Produits
            if (msg.includes('produit') || msg.includes('vendre') || msg.includes('ebook') || msg.includes('formation')) {
                return knowledgeBase.responses.products;
            }

            // Marketplace
            if (msg.includes('marketplace') || msg.includes('marché')) {
                return knowledgeBase.responses.marketplace;
            }

            // Retrait
            if (msg.includes('retrait') || msg.includes('paiement') || msg.includes('orange') || msg.includes('mtn')) {
                return knowledgeBase.responses.withdrawal;
            }

            // Site web
            if (msg.includes('site') || msg.includes('web')) {
                return knowledgeBase.responses.website;
            }

            // Support
            if (msg.includes('aide') || msg.includes('support') || msg.includes('contact')) {
                return knowledgeBase.responses.support;
            }

            // Réponse par défaut
            return {
                text: "🤔 Je ne suis pas sûr de comprendre. Voici ce que je peux vous expliquer :",
                quickReplies: [
                    "Comment ça marche ?",
                    "Gagner de l'argent",
                    "Les produits",
                    "Support"
                ]
            };
        }

        // Réponses rapides
        window.handleQuickReply = function(reply) {
            messageInput.value = reply;
            sendMessage();
        };

        // Scroll automatique
        function scrollToBottom() {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }

        // Démarrage
        init();
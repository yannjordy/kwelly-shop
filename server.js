// backend/server.js
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
require('dotenv').config();

const app = express();

// ⚙️ CONFIGURATION
const PORT = process.env.PORT || 3000;
const LYGOS_API_KEY = process.env.LYGOS_API_KEY; // Clé stockée en variable d'environnement
const LYGOS_API_URL = 'https://api.lygosapp.com/v1/payments/initialize';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8080';

// Middleware
app.use(cors({
    origin: FRONTEND_URL,
    credentials: true
}));
app.use(express.json());

// Middleware de logging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// ========== ROUTES ==========

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Initialiser un paiement Lygos
app.post('/api/payment/initialize', async (req, res) => {
    try {
        const { orderId, shopId, amount, currency, customer, product } = req.body;

        // Validation des données
        if (!orderId || !shopId || !amount || !customer || !product) {
            return res.status(400).json({ 
                error: 'Données manquantes',
                required: ['orderId', 'shopId', 'amount', 'customer', 'product']
            });
        }

        // Validation de l'email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(customer.email)) {
            return res.status(400).json({ error: 'Email invalide' });
        }

        // Validation du montant
        if (typeof amount !== 'number' || amount <= 0) {
            return res.status(400).json({ error: 'Montant invalide' });
        }

        // Formater le numéro de téléphone
        const formattedPhone = formatPhoneForLygos(customer.phone);

        // Préparer le payload Lygos
        const lygosPayload = {
            amount: Math.round(amount),
            currency: currency || 'XAF',
            customer: {
                name: customer.name,
                email: customer.email,
                phone: formattedPhone
            },
            description: `Achat: ${product.name}`,
            reference: orderId.toString(),
            callback_url: `${process.env.BACKEND_URL}/api/webhook/lygos`,
            return_url: `${FRONTEND_URL}/?shop_id=${shopId}&order_id=${orderId}&status=success`,
            cancel_url: `${FRONTEND_URL}/?shop_id=${shopId}&order_id=${orderId}&status=cancelled`,
            metadata: {
                shop_id: shopId,
                product_id: product.id,
                product_name: product.name,
                order_id: orderId
            }
        };

        console.log('📤 Envoi vers Lygos API...');

        // Appel à l'API Lygos
        const lygosResponse = await fetch(LYGOS_API_URL, {
            method: 'POST',
            headers: {
                'api-key': LYGOS_API_KEY,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(lygosPayload)
        });

        const responseText = await lygosResponse.text();
        console.log(`📥 Réponse Lygos (${lygosResponse.status}):`, responseText);

        if (!lygosResponse.ok) {
            throw new Error(`Erreur API Lygos (${lygosResponse.status}): ${responseText}`);
        }

        const lygosData = JSON.parse(responseText);

        // Extraire l'URL de paiement
        const paymentUrl = lygosData.payment_url 
                        || lygosData.checkout_url 
                        || lygosData.url 
                        || lygosData.data?.payment_url;

        if (!paymentUrl) {
            throw new Error('URL de paiement non trouvée dans la réponse Lygos');
        }

        const transactionId = lygosData.transaction_id || lygosData.id || lygosData.data?.id;

        console.log('✅ Paiement initialisé avec succès');

        // Retourner les données au frontend
        res.json({
            success: true,
            paymentUrl,
            transactionId,
            lygosResponse: {
                id: transactionId,
                status: lygosData.status || 'pending'
            }
        });

    } catch (error) {
        console.error('❌ Erreur initialisation paiement:', error);
        res.status(500).json({ 
            error: 'Erreur lors de l\'initialisation du paiement',
            message: error.message 
        });
    }
});

// Webhook Lygos pour les notifications de paiement
app.post('/api/webhook/lygos', async (req, res) => {
    try {
        console.log('🔔 Webhook Lygos reçu:', JSON.stringify(req.body, null, 2));

        const { transaction_id, status, reference, amount, metadata } = req.body;

        // Vérifier la signature (si Lygos fournit une signature)
        const signature = req.headers['x-lygos-signature'];
        if (signature && !verifyLygosSignature(req.body, signature)) {
            console.error('❌ Signature invalide');
            return res.status(401).json({ error: 'Signature invalide' });
        }

        // Traiter la notification selon le statut
        if (status === 'success' || status === 'completed') {
            console.log(`✅ Paiement réussi pour la commande ${reference}`);
            
            // Ici, vous pouvez mettre à jour Supabase via une fonction Edge ou directement
            // Exemple: appeler une Edge Function Supabase pour mettre à jour la commande
            
            // await updateOrderStatus(reference, 'paid', transaction_id);
        } else if (status === 'failed' || status === 'cancelled') {
            console.log(`❌ Paiement échoué/annulé pour la commande ${reference}`);
            // await updateOrderStatus(reference, 'failed', transaction_id);
        }

        // Toujours répondre 200 pour confirmer la réception
        res.status(200).json({ received: true });

    } catch (error) {
        console.error('❌ Erreur webhook:', error);
        res.status(500).json({ error: 'Erreur traitement webhook' });
    }
});

// Vérifier le statut d'un paiement
app.get('/api/payment/status/:orderId', async (req, res) => {
    try {
        const { orderId } = req.params;

        // Appeler l'API Lygos pour vérifier le statut
        const statusResponse = await fetch(`${LYGOS_API_URL}/${orderId}`, {
            method: 'GET',
            headers: {
                'api-key': LYGOS_API_KEY,
                'Accept': 'application/json'
            }
        });

        if (!statusResponse.ok) {
            throw new Error('Erreur lors de la vérification du statut');
        }

        const statusData = await statusResponse.json();

        res.json({
            success: true,
            status: statusData.status,
            data: statusData
        });

    } catch (error) {
        console.error('❌ Erreur vérification statut:', error);
        res.status(500).json({ 
            error: 'Erreur lors de la vérification du statut',
            message: error.message 
        });
    }
});

// ========== FONCTIONS UTILITAIRES ==========

function formatPhoneForLygos(phone) {
    const cleaned = phone.replace(/[\s\-\(\)]/g, '');
    if (cleaned.startsWith('+237')) return cleaned;
    if (cleaned.startsWith('237')) return '+' + cleaned;
    if (cleaned.startsWith('6')) return '+237' + cleaned;
    return cleaned;
}

function verifyLygosSignature(payload, signature) {
    // Vérifier la signature HMAC si Lygos la fournit
    const secret = process.env.LYGOS_WEBHOOK_SECRET;
    if (!secret) return true; // Si pas de secret configuré, on skip la vérification
    
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    const computedSignature = hmac.digest('hex');
    
    return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(computedSignature)
    );
}

// Gestion des erreurs globale
app.use((err, req, res, next) => {
    console.error('❌ Erreur serveur:', err);
    res.status(500).json({ 
        error: 'Erreur interne du serveur',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// 404
app.use((req, res) => {
    res.status(404).json({ error: 'Route non trouvée' });
});

// Démarrage du serveur
app.listen(PORT, () => {
    console.log(`✅ Serveur backend démarré sur le port ${PORT}`);
    console.log(`🔒 Clé Lygos configurée: ${LYGOS_API_KEY ? 'Oui' : 'Non'}`);
    console.log(`🌍 Frontend URL: ${FRONTEND_URL}`);
});

module.exports = app;
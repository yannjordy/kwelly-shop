


const SUPABASE_URL = 'https://tdkuclefcepzlmoojslh.supabase.co'; 
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRka3VjbGVmY2Vwemxtb29qc2xoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2NDc0MjgsImV4cCI6MjA3NzIyMzQyOH0.O2GDaUgospx0_rraJNBGmBLnVcOV16e1340sjGUZyk8';


let supabaseClient = null;

// Initialiser Supabase
function initializeSupabase() {
    if (!supabaseClient && window.supabase) {
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    return supabaseClient;
}


window.KwellyAPI = {
    
    
    async initializeApp() {
        try {
            const supabase = initializeSupabase();
            
            // Récupérer la session actuelle
            const { data: { session }, error } = await supabase.auth.getSession();
            
            if (error) throw error;
            
            if (session && session.user) {
                // Utilisateur connecté
                const user = session.user;
                
                // Récupérer les données complètes de l'utilisateur
                const { data: userData, error: userError } = await supabase
                    .from('users')
                    .select('*')
                    .eq('id', user.id)
                    .single();
                
                if (userError && userError.code !== 'PGRST116') {
                    console.error('Erreur récupération utilisateur:', userError);
                }
                
                // Récupérer la boutique de l'utilisateur
                let shop = null;
                const storedShopId = localStorage.getItem('currentShopId');
                
                if (storedShopId) {
                    const { data: shopData, error: shopError } = await supabase
                        .from('shops')
                        .select('*')
                        .eq('id', storedShopId)
                        .single();
                    
                    if (!shopError) {
                        shop = shopData;
                    }
                } else {
                    // Récupérer la première boutique de l'utilisateur
                    const { data: shops, error: shopsError } = await supabase
                        .from('shops')
                        .select('*')
                        .eq('user_id', user.id)
                        .limit(1);
                    
                    if (!shopsError && shops && shops.length > 0) {
                        shop = shops[0];
                        localStorage.setItem('currentShopId', shop.id);
                    }
                }
                
                return {
                    user: userData || user,
                    shop: shop,
                    session: session
                };
            }
            
            return null;
            
        } catch (error) {
            console.error('Erreur initialisation:', error);
            return null;
        }
    },
    
    /**
     * Connexion avec email et mot de passe
     */
    async signIn(email, password) {
        try {
            const supabase = initializeSupabase();
            
            const { data, error } = await supabase.auth.signInWithPassword({
                email: email,
                password: password
            });
            
            if (error) throw error;
            
            return {
                user: data.user,
                session: data.session,
                error: null
            };
            
        } catch (error) {
            console.error('Erreur de connexion:', error);
            return {
                user: null,
                session: null,
                error: error
            };
        }
    },
    
    /**
     * Inscription avec email et mot de passe
     */
    async signUp(email, password, name) {
        try {
            const supabase = initializeSupabase();
            
            const { data, error } = await supabase.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: {
                        name: name,
                        full_name: name
                    }
                }
            });
            
            if (error) throw error;
            
            // Créer l'entrée utilisateur dans la table users
            if (data.user) {
                const { error: insertError } = await supabase
                    .from('users')
                    .insert([
                        {
                            id: data.user.id,
                            email: email,
                            name: name,
                            created_at: new Date().toISOString()
                        }
                    ]);
                
                if (insertError) {
                    console.error('Erreur création profil:', insertError);
                }
            }
            
            return {
                user: data.user,
                session: data.session,
                error: null
            };
            
        } catch (error) {
            console.error('Erreur d\'inscription:', error);
            return {
                user: null,
                session: null,
                error: error
            };
        }
    },
    
    /**
     * Connexion avec un provider (Google, Facebook, etc.)
     */
    async signInWithProvider(provider) {
        try {
            const supabase = initializeSupabase();
            
            const { data, error } = await supabase.auth.signInWithOAuth({
                provider: provider,
                options: {
                    redirectTo: window.location.origin + '/tableau2.html'
                }
            });
            
            if (error) throw error;
            
            return {
                user: data.user,
                session: data.session,
                error: null
            };
            
        } catch (error) {
            console.error(`Erreur connexion ${provider}:`, error);
            return {
                user: null,
                session: null,
                error: error
            };
        }
    },
    
    /**
     * Déconnexion
     */
    async signOut() {
        try {
            const supabase = initializeSupabase();
            
            const { error } = await supabase.auth.signOut();
            
            if (error) throw error;
            
            // Nettoyer le localStorage
            localStorage.removeItem('currentShopId');
            
            return { error: null };
            
        } catch (error) {
            console.error('Erreur déconnexion:', error);
            return { error: error };
        }
    },
    
    /**
     * Réinitialisation du mot de passe
     */
    async resetPassword(email) {
        try {
            const supabase = initializeSupabase();
            
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin + '/reset-password.html'
            });
            
            if (error) throw error;
            
            return { error: null };
            
        } catch (error) {
            console.error('Erreur reset password:', error);
            return { error: error };
        }
    },
    
    // ============================================
    // GESTION UTILISATEUR
    // ============================================
    
    /**
     * Mettre à jour le profil utilisateur
     */
    async updateUserProfile(userId, data) {
        try {
            const supabase = initializeSupabase();
            
            const { data: userData, error } = await supabase
                .from('users')
                .update(data)
                .eq('id', userId)
                .select()
                .single();
            
            if (error) throw error;
            
            return userData;
            
        } catch (error) {
            console.error('Erreur mise à jour profil:', error);
            throw error;
        }
    },
    
    /**
     * Upload de la photo de profil
     */
    async uploadProfilePhoto(file, userId) {
        try {
            const supabase = initializeSupabase();
            
            // Générer un nom de fichier unique
            const fileExt = file.name.split('.').pop();
            const fileName = `${userId}-${Date.now()}.${fileExt}`;
            const filePath = `profile-photos/${fileName}`;
            
            // Upload du fichier
            const { error: uploadError } = await supabase.storage
                .from('user-content')
                .upload(filePath, file);
            
            if (uploadError) throw uploadError;
            
            // Récupérer l'URL publique
            const { data: urlData } = supabase.storage
                .from('user-content')
                .getPublicUrl(filePath);
            
            return {
                url: urlData.publicUrl,
                path: filePath
            };
            
        } catch (error) {
            console.error('Erreur upload photo:', error);
            throw error;
        }
    },
    
    // ============================================
    // GESTION BOUTIQUES
    // ============================================
    
    /**
     * Créer une nouvelle boutique
     */
    async createShop(userId, shopData) {
        try {
            const supabase = initializeSupabase();
            
            const { data, error } = await supabase
                .from('shops')
                .insert([
                    {
                        user_id: userId,
                        name: shopData.name,
                        category: shopData.category || null,
                        description: shopData.description || null,
                        logo_url: shopData.logo_url || null,
                        logo_path: shopData.logo_path || null,
                        logo_gradient: shopData.logo_gradient || null,
                        products_interest: shopData.products_interest || [],
                        goal: shopData.goal || null,
                        created_at: new Date().toISOString()
                    }
                ])
                .select()
                .single();
            
            if (error) throw error;
            
            return data;
            
        } catch (error) {
            console.error('Erreur création boutique:', error);
            throw error;
        }
    },
    
    /**
     * Récupérer les boutiques d'un utilisateur
     */
    async getUserShops(userId) {
        try {
            const supabase = initializeSupabase();
            
            const { data, error } = await supabase
                .from('shops')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });
            
            if (error) throw error;
            
            return data;
            
        } catch (error) {
            console.error('Erreur récupération boutiques:', error);
            throw error;
        }
    },
    
    /**
     * Upload du logo de boutique
     */
    async uploadShopLogo(file, userId) {
        try {
            const supabase = initializeSupabase();
            
            // Générer un nom de fichier unique
            const fileExt = file.name.split('.').pop();
            const fileName = `${userId}-${Date.now()}.${fileExt}`;
            const filePath = `shop-logos/${fileName}`;
            
            // Upload du fichier
            const { error: uploadError } = await supabase.storage
                .from('user-content')
                .upload(filePath, file);
            
            if (uploadError) throw uploadError;
            
            // Récupérer l'URL publique
            const { data: urlData } = supabase.storage
                .from('user-content')
                .getPublicUrl(filePath);
            
            return {
                url: urlData.publicUrl,
                path: filePath
            };
            
        } catch (error) {
            console.error('Erreur upload logo:', error);
            throw error;
        }
    },
    
    // ============================================
    // GESTION PRODUITS
    // ============================================
    
    /**
     * Récupérer les produits d'une boutique
     */
    async getShopProducts(shopId) {
        try {
            const supabase = initializeSupabase();
            
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('shop_id', shopId)
                .order('created_at', { ascending: false });
            
            if (error) throw error;
            
            return data || [];
            
        } catch (error) {
            console.error('Erreur récupération produits:', error);
            return [];
        }
    },
    
    
    async getSalesStats(shopId) {
        try {
            const supabase = initializeSupabase();
            
            const { data, error } = await supabase
                .from('orders')
                .select('total, status')
                .eq('shop_id', shopId);
            
            if (error) throw error;
            
            const stats = {
                totalSales: 0,
                totalNet: 0,
                orderCount: 0
            };
            
            if (data && data.length > 0) {
                data.forEach(order => {
                    if (order.status === 'completed') {
                        stats.totalSales += order.total || 0;
                        stats.totalNet += (order.total || 0) * 0.95; // 5% de frais
                        stats.orderCount++;
                    }
                });
            }
            
            return stats;
            
        } catch (error) {
            console.error('Erreur stats ventes:', error);
            return {
                totalSales: 0,
                totalNet: 0,
                orderCount: 0
            };
        }
    },
    
    // ============================================
    // UTILITAIRES
    // ============================================
    
    /**
     * Formater un montant en FCFA
     */
    formatCurrency(amount) {
        return new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: 'XAF',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount || 0);
    },
    
    /**
     * Formater une date
     */
    formatDate(date) {
        return new Intl.DateTimeFormat('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date(date));
    }
};

// Initialiser Supabase au chargement du script
initializeSupabase();

console.log('✅ Kwelly API initialisée');

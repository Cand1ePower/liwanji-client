<script>
import DB from '@/common/db.js';
import updater from '@/common/updater.js';

export default {
    onLaunch: function() {
        console.log('App Launch');
        
        // Auto Update Check (Silent)
        // #ifdef APP-PLUS
        updater.checkUpdate(true);
        // #endif
        
        // 初始化数据库 (保持原有逻辑)
        try {
            DB.initDB().then(() => {
                DB.syncData();
            });
        } catch(e) {
            console.error('App init error:', e);
        }
    },
    onShow: function() {
        console.log('App Show');
        
        // 1. 每次回到前台尝试同步数据
        DB.syncData();
        
        // === 方案二：暴力隐藏导航栏 ===
        // #ifdef APP-PLUS
        // 核心代码：直接隐藏系统导航栏
        // 放在 onShow 里是为了防止用户切换到后台再切回来时，导航栏又被系统自动带出来了
        plus.navigator.hideSystemNavigation();
        // #endif
    },
    onHide: function() {
        console.log('App Hide');
    }
}
</script>

<style>
    /* Global CSS */
    view, text, image, scroll-view {
        box-sizing: border-box;
    }
    
    body, page {
        margin: 0;
        padding: 0;
        height: 100%;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
        
        /* 保持你的主题背景色，防止任何缝隙透出白色 */
        background-color: #F8FAFC; 
        
        /* 既然隐藏了导航栏，就不需要底部 padding 了 */
        padding-bottom: 0 !important;
    }

    /* Global Animations */
    @keyframes slide-in-up {
        0% { opacity: 0; transform: translateY(20px); }
        100% { opacity: 1; transform: translateY(0); }
    }
    
    /* Staggered Animation Utilities */
    .stagger-1 { animation: slide-in-up 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both; animation-delay: 0ms; }
    .stagger-2 { animation: slide-in-up 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both; animation-delay: 60ms; }
    .stagger-3 { animation: slide-in-up 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both; animation-delay: 120ms; }
    .stagger-4 { animation: slide-in-up 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both; animation-delay: 180ms; }
    .stagger-5 { animation: slide-in-up 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both; animation-delay: 240ms; }
</style>
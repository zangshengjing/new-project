export default function TabBar({ tabs, activeTab, onTabChange, unreadCount }) {
  return (
    <div className="relative z-10 bg-dark-surface/30 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4">
        <nav className="flex overflow-x-auto scrollbar-none -mb-px">
          {tabs.map((tab, index) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`
                  relative flex items-center gap-2 px-5 py-3.5 text-sm font-medium whitespace-nowrap
                  transition-all duration-200 rounded-t-lg border-b-[2px]
                  ${isActive 
                    ? 'text-primary-400 border-primary-400 bg-primary-400/10' 
                    : 'border-transparent text-text-muted hover:text-text-secondary hover:bg-dark-card/30'
                  }
                `}
                style={{ 
                  animationDelay: `${index * 50}ms`,
                }}
              >
                <span className="text-base transition-transform duration-200">
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
                
                {/* 通知徽章 */}
                {tab.id === 'alerts' && unreadCount > 0 && (
                  <span className="relative flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full bg-accent-500 text-white animate-pulse">
                    {unreadCount}
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-accent-500 rounded-full animate-ping opacity-75" />
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

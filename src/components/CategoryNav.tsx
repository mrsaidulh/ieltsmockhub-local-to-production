import React from 'react';
import { LayoutGrid, Headphones, BookOpen, SquarePen, Mic, Sparkles, Radio, Lock, Unlock } from 'lucide-react';
import { TestCategory, TestType } from '../types';

interface CategoryNavProps {
  activeCategory: TestCategory;
  onSelectCategory: (category: TestCategory) => void;
  activeType: TestType | 'All' | 'Analytics' | 'Vocabulary' | 'Admin';
  onSelectType: (type: TestType | 'All' | 'Analytics' | 'Vocabulary' | 'Admin') => void;
  isAdmin: boolean;
  onAdminAuthClick: () => void;
}

export default function CategoryNav({
  activeCategory,
  onSelectCategory,
  activeType,
  onSelectType,
  isAdmin,
  onAdminAuthClick,
}: CategoryNavProps) {
  
  const categories = [
    { id: 'all' as TestCategory, label: 'IELTS Mock Test', icon: LayoutGrid },
    { id: 'listening' as TestCategory, label: 'Listening', icon: Headphones },
    { id: 'reading' as TestCategory, label: 'Reading', icon: BookOpen },
    { id: 'writing' as TestCategory, label: 'Writing', icon: SquarePen },
    { id: 'speaking' as TestCategory, label: 'Speaking', icon: Mic },
    { id: 'live-speaking' as TestCategory, label: 'LIVE AI Speaking', icon: Radio },
  ];

  return (
    <div className="w-full bg-white border-b border-gray-100 shadow-sm" id="category-navigation">
      {/* Primary Category Menu */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center overflow-x-auto scrollbar-none">
          <nav className="flex space-x-7">
            {categories.map((cat) => {
              const IconComponent = cat.icon;
              const isActive = activeCategory === cat.id;
              const isLiveSpeaking = cat.id === 'live-speaking';
              
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    onSelectCategory(cat.id);
                    // Reset to All unless it's analytics
                    if (activeType === 'Analytics') {
                      onSelectType('All');
                    }
                  }}
                  className={`group relative flex h-14 items-center gap-2 border-b-2 px-1 text-sm font-medium transition-all active:scale-95 whitespace-nowrap ${
                    isActive
                      ? 'border-rose-600 text-rose-600 font-semibold'
                      : isLiveSpeaking 
                        ? 'border-transparent text-rose-600 hover:border-rose-300 font-bold'
                        : 'border-transparent text-gray-500 hover:border-gray-200 hover:text-gray-700'
                  }`}
                >
                  <IconComponent className={`h-4.5 w-4.5 ${
                    isActive ? 'text-rose-600' : isLiveSpeaking ? 'text-rose-500 group-hover:text-rose-600' : 'text-gray-400 group-hover:text-gray-500'
                  }`} />

                  {isLiveSpeaking ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100/80 px-2.5 py-0.5 text-xs font-extrabold text-rose-600 border border-rose-300 shadow-2xs animate-pulse">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-600"></span>
                      </span>
                      Live Speaking
                    </span>
                  ) : (
                    <span>{cat.label}</span>
                  )}

                  {isActive && (
                    <div className="absolute bottom-0 left-0 h-[2px] w-full bg-rose-600" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Secondary Bar - Filters & Sub-categories */}
      <div className="border-t border-gray-50 bg-gray-50/50 py-2.5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3">
          
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
            {/* All Tests Badge */}
            <button
              onClick={() => onSelectType('All')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                activeType === 'All'
                  ? 'bg-white text-gray-950 shadow-sm border border-gray-200'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              All Tests
            </button>

            {/* Academic Tests Badge */}
            <button
              onClick={() => onSelectType('Academic')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                activeType === 'Academic'
                  ? 'bg-white text-gray-950 shadow-sm border border-gray-200'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              Academic
            </button>

            {/* General Training Badge */}
            <button
              onClick={() => onSelectType('General')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                activeType === 'General'
                  ? 'bg-white text-gray-950 shadow-sm border border-gray-200'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              General Training
            </button>
          </div>

          {/* Right aligned action - Admin Panel Toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (isAdmin) {
                  onSelectType('Admin');
                } else {
                  onAdminAuthClick();
                }
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                activeType === 'Admin'
                  ? 'bg-rose-600 text-white border border-rose-600 shadow-sm'
                  : isAdmin
                  ? 'bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 shadow-sm'
                  : 'bg-white hover:bg-gray-100 text-gray-500 border border-gray-200'
              }`}
            >
              {isAdmin ? (
                <Unlock className="h-3.5 w-3.5 text-rose-500" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-gray-400" />
              )}
              <span>Admin Panel</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

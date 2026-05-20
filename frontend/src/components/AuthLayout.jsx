import React from 'react';

const AuthLayout = ({ title, subtitle, children }) => {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 font-sans">
            <div className="w-full max-w-[400px] bg-white dark:bg-gray-800 rounded-lg shadow-2xl overflow-hidden">
                {/* Header Section */}
                <div className="relative bg-[#1e2330] p-8 pb-12 overflow-hidden text-center">
                    {/* Geometric Shapes */}
                    <div className="absolute top-[-20px] left-[-20px] w-20 h-20 bg-blue-500/20 rounded-lg transform rotate-45"></div>
                    <div className="absolute top-[10%] right-[10%] w-10 h-10 bg-blue-500/30 rounded-lg transform rotate-12"></div>
                    <div className="absolute bottom-[-10px] right-[-10px] w-24 h-24 bg-blue-600/10 rounded-full"></div>
                    <div className="absolute top-0 right-1/4 w-16 h-16 bg-blue-400/10 rotate-45"></div>

                    <div className="relative z-10">
                        <h1 className="text-2xl font-bold text-white mb-2">{title}</h1>
                        <p className="text-gray-300 text-sm">{subtitle}</p>
                    </div>
                </div>

                {/* Form Section */}
                <div className="p-8 -mt-4 bg-white dark:bg-gray-800 rounded-t-3xl relative">
                    {children}
                </div>
            </div>
        </div>
    );
};

export default AuthLayout;

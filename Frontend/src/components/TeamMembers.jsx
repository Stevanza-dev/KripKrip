import React from 'react';
import { Users, Github, Linkedin, Mail } from 'lucide-react';

import stevanImg from '../assets/stevan.JPG';
import alvinImg from '../assets/alvin.jpeg';
import aufaImg from '../assets/aufa.jpeg';
import faizalImg from '../assets/faizal.png';

export const TeamMembers = () => {
    const members = [
        {
            id: 1,
            name: 'M. Stevanza Sylvester',
            nim: 'NIM. 2304130096',
            role: 'Member KripKrip',
            image: stevanImg,
        },
        {
            id: 2,
            name: 'M. Alvin Adinata',
            nim: 'NIM. 2304130114',
            role: 'Member KripKrip',
            image: alvinImg,
        },
        {
            id: 3,
            name: 'Aufa Putra Wicaksono',
            nim: 'NIM. 2304130120',
            role: 'Member KripKrip',
            image: aufaImg,
        },
        {
            id: 4,
            name: 'Faizal Rifky Abdilah',
            nim: 'NIM. 2304130128',
            role: 'Member KripKrip',
            image: faizalImg,
        },
    ];

    return (
        <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex flex-col items-center mb-12 text-center">
                <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 rounded-full mb-4">
                    <Users className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-2">
                    Our Team
                </h1>
                <p className="text-gray-500 dark:text-gray-400 max-w-xl">
                    Meet the brilliant minds behind this cryptography project.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {members.map((member) => (
                    <div
                        key={member.id}
                        className="group bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 flex flex-col items-center hover:shadow-xl dark:shadow-none transition-all duration-300 hover:-translate-y-1"
                    >
                        <div className="mb-4 relative">
                            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-indigo-50 dark:border-slate-800 bg-gray-100 dark:bg-slate-800 shadow-inner">
                                <img
                                    src={member.image}
                                    alt={member.name}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="absolute bottom-0 right-0 w-6 h-6 bg-green-500 border-2 border-white dark:border-slate-900 rounded-full" title="Active Contributor"></div>
                        </div>

                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                            {member.name}
                        </h3>
                        <p className="text-sm font-mono text-indigo-600 dark:text-indigo-400 font-medium bg-indigo-50 dark:bg-indigo-900/20 px-3 py-1 rounded-full mb-2">
                            {member.nim}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400 mb-6 font-medium uppercase tracking-wider">
                            {member.role}
                        </p>

                        <div className="flex gap-3 text-gray-400 dark:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-y-2 group-hover:translate-y-0">
                            <button className="p-2 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                                <Github className="w-5 h-5" />
                            </button>
                            <button className="p-2 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                                <Linkedin className="w-5 h-5" />
                            </button>
                            <button className="p-2 hover:text-red-500 dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                                <Mail className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

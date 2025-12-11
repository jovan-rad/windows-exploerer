'use client';

import React, { useState, useEffect } from 'react';
import { FileText, Calendar, User, Shield, HardDrive, Clock, Eye, EyeOff, Lock } from 'lucide-react';
import { FileItem, FileAttributes, AttributesViewProps } from '@/types/dms';

const AttributesView: React.FC<AttributesViewProps> = ({ item, className = '' }) => {
  const [attributes, setAttributes] = useState<FileAttributes | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['basic', 'permissions']));

  useEffect(() => {
    if (item) {
      loadAttributes(item.path);
    } else {
      setAttributes(null);
    }
  }, [item]);

  const loadAttributes = async (filePath: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`/api/filesystem?path=${encodeURIComponent(filePath)}&action=attributes`);
      
      if (!response.ok) {
        throw new Error('Failed to load file attributes');
      }
      
      const data = await response.json();
      setAttributes(data.attributes);
    } catch (err) {
      console.error('Error loading attributes:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(section)) {
        newSet.delete(section);
      } else {
        newSet.add(section);
      }
      return newSet;
    });
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(new Date(date));
  };

  const formatPermissions = (permissions: string): string => {
    if (permissions === 'Read Only' || permissions === 'Read/Write') {
      return permissions;
    } else {
      const owner = permissions.slice(0, 3);
      const group = permissions.slice(3, 6);
      const other = permissions.slice(6, 9);
      
      return `Owner: ${owner} | Group: ${group} | Other: ${other}`;
    }
  };

  const AttributeRow: React.FC<{ label: string; value: string | number; icon?: React.ReactNode }> = ({ 
    label, 
    value, 
    icon 
  }) => (
    <div className="flex items-center gap-3 py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
      {icon && <div className="w-5 h-5 text-gray-500 dark:text-gray-400">{icon}</div>}
      <div className="flex-1">
        <div className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</div>
        <div className="text-sm text-gray-600 dark:text-gray-400 break-all">{value}</div>
      </div>
    </div>
  );

  const SectionHeader: React.FC<{ 
    title: string; 
    section: string; 
    icon: React.ReactNode;
    defaultExpanded?: boolean;
  }> = ({ title, section, icon, defaultExpanded = true }) => {
    const isExpanded = expandedSections.has(section);
    
    return (
      <button
        className="w-full flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        onClick={() => toggleSection(section)}
        aria-expanded={isExpanded}
        aria-controls={`section-${section}`}
      >
        {icon}
        <span className="flex-1 text-left font-semibold text-gray-800 dark:text-gray-200">{title}</span>
        <div className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>
    );
  };

  if (!item) {
    return (
      <div className={`h-full flex items-center justify-center text-gray-500 dark:text-gray-400 ${className}`}>
        <div className="text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>Select a file or folder to view its attributes</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={`h-full flex items-center justify-center ${className}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-500 dark:text-gray-400">Loading attributes...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`h-full flex items-center justify-center text-red-600 dark:text-red-400 ${className}`}>
        <div className="text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>Error loading attributes: {error}</p>
        </div>
      </div>
    );
  }

  if (!attributes) {
    return (
      <div className={`h-full flex items-center justify-center text-gray-500 dark:text-gray-400 ${className}`}>
        <div className="text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No attributes available</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`h-full overflow-auto ${className}`}>
      <div className="p-2 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
          Properties
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate" title={attributes.name}>
          {attributes.name}
        </p>
      </div>

      <div className="space-y-1">
        <div>
          <SectionHeader
            title="Basic Information"
            section="basic"
            icon={<FileText className="w-5 h-5" />}
          />
          {expandedSections.has('basic') && (
            <div id="section-basic" className="p-3 space-y-1">
              <AttributeRow
                label="Name"
                value={attributes.name}
                icon={<FileText className="w-4 h-4" />}
              />
              <AttributeRow
                label="Type"
                value={attributes.type}
                icon={<FileText className="w-4 h-4" />}
              />
              <AttributeRow
                label="Size"
                value={formatFileSize(attributes.size)}
                icon={<HardDrive className="w-4 h-4" />}
              />
              <AttributeRow
                label="Location"
                value={attributes.path}
                icon={<FileText className="w-4 h-4" />}
              />
              {attributes.extension && (
                <AttributeRow
                  label="Extension"
                  value={attributes.extension}
                  icon={<FileText className="w-4 h-4" />}
                />
              )}
              {attributes.mimeType && (
                <AttributeRow
                  label="MIME Type"
                  value={attributes.mimeType}
                  icon={<FileText className="w-4 h-4" />}
                />
              )}
            </div>
          )}
        </div>

        <div>
          <SectionHeader
            title="Date Information"
            section="dates"
            icon={<Calendar className="w-5 h-5" />}
          />
          {expandedSections.has('dates') && (
            <div id="section-dates" className="p-3 space-y-1">
              <AttributeRow
                label="Created"
                value={formatDate(attributes.created)}
                icon={<Calendar className="w-4 h-4" />}
              />
              <AttributeRow
                label="Modified"
                value={formatDate(attributes.modified)}
                icon={<Clock className="w-4 h-4" />}
              />
              <AttributeRow
                label="Accessed"
                value={formatDate(attributes.accessed)}
                icon={<Clock className="w-4 h-4" />}
              />
            </div>
          )}
        </div>

        <div>
          <SectionHeader
            title="Permissions"
            section="permissions"
            icon={<Shield className="w-5 h-5" />}
          />
          {expandedSections.has('permissions') && (
            <div id="section-permissions" className="p-3 space-y-1">
              <AttributeRow
                label="Owner"
                value={attributes.owner}
                icon={<User className="w-4 h-4" />}
              />
              <AttributeRow
                label="Group"
                value={attributes.group}
                icon={<User className="w-4 h-4" />}
              />
              <AttributeRow
                label="Permissions"
                value={formatPermissions(attributes.permissions)}
                icon={<Shield className="w-4 h-4" />}
              />
              <AttributeRow
                label="Read Only"
                value={attributes.isReadOnly ? 'Yes' : 'No'}
                icon={attributes.isReadOnly ? <Lock className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
              />
            </div>
          )}
        </div>

        <div>
          <SectionHeader
            title="Additional Properties"
            section="additional"
            icon={<Eye className="w-5 h-5" />}
          />
          {expandedSections.has('additional') && (
            <div id="section-additional" className="p-3 space-y-1">
              <AttributeRow
                label="Hidden"
                value={attributes.isHidden ? 'Yes' : 'No'}
                icon={attributes.isHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              />
              <AttributeRow
                label="Directory"
                value={attributes.isDirectory ? 'Yes' : 'No'}
                icon={<FileText className="w-4 h-4" />}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttributesView;

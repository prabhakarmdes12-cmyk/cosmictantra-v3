import React, { createContext, useContext, useState, useRef, useId, forwardRef } from 'react';
import styles from './Tabs.module.css';

export type TabsVariant = 'segmented' | 'underline';

interface TabsContextValue {
  activeTab: string;
  setActiveTab: (value: string) => void;
  variant: TabsVariant;
  baseId: string;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(componentName: string) {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error(`${componentName} must be used within a <Tabs> container`);
  }
  return context;
}

export interface TabsProps extends React.HTMLAttributes<HTMLDivElement> {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  variant?: TabsVariant;
  children: React.ReactNode;
}

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(({
  defaultValue,
  value,
  onValueChange,
  variant = 'segmented',
  children,
  className = '',
  id,
  ...props
}, ref) => {
  const [internalValue, setInternalValue] = useState<string>(defaultValue || '');
  const activeTab = value !== undefined ? value : internalValue;
  const reactId = useId();
  const baseId = id || `chiti-tabs-${reactId.replace(/:/g, '')}`;

  const setActiveTab = (val: string) => {
    if (value === undefined) {
      setInternalValue(val);
    }
    onValueChange?.(val);
  };

  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab, variant, baseId }}>
      <div
        ref={ref}
        id={baseId}
        className={`${styles.container} ${className}`.trim()}
        {...props}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
});

Tabs.displayName = 'ChitiTabs';

/* ── Tabs.List ── */
export interface TabListProps extends React.HTMLAttributes<HTMLDivElement> {
  'aria-label'?: string;
  children: React.ReactNode;
}

export const TabList = forwardRef<HTMLDivElement, TabListProps>(({
  children,
  className = '',
  'aria-label': ariaLabel,
  ...props
}, ref) => {
  const { variant } = useTabsContext('Tabs.List');
  const listRef = useRef<HTMLDivElement | null>(null);

  const setMergedRef = (el: HTMLDivElement | null) => {
    listRef.current = el;
    if (typeof ref === 'function') ref(el);
    else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!listRef.current) return;
    const tabs = Array.from(listRef.current.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
    const currentIndex = tabs.findIndex(tab => tab === document.activeElement);
    if (currentIndex === -1) return;

    let nextIndex = currentIndex;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIndex = (currentIndex + 1) % tabs.length;
      tabs[nextIndex].focus();
      tabs[nextIndex].click();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      tabs[nextIndex].focus();
      tabs[nextIndex].click();
    } else if (e.key === 'Home') {
      e.preventDefault();
      tabs[0].focus();
      tabs[0].click();
    } else if (e.key === 'End') {
      e.preventDefault();
      tabs[tabs.length - 1].focus();
      tabs[tabs.length - 1].click();
    }
  };

  const variantClass = variant === 'underline' ? styles.variant_underline : styles.variant_segmented;

  return (
    <div
      ref={setMergedRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`${styles.tabList} ${variantClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
});

TabList.displayName = 'ChitiTabList';

/* ── Tabs.Tab ── */
export interface TabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export const Tab = forwardRef<HTMLButtonElement, TabProps>(({
  value,
  icon,
  children,
  className = '',
  disabled = false,
  ...props
}, ref) => {
  const { activeTab, setActiveTab, baseId } = useTabsContext('Tabs.Tab');
  const isActive = activeTab === value;
  const tabId = `${baseId}-tab-${value}`;
  const panelId = `${baseId}-panel-${value}`;

  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      id={tabId}
      aria-selected={isActive}
      aria-controls={panelId}
      tabIndex={isActive ? 0 : -1}
      disabled={disabled}
      onClick={() => !disabled && setActiveTab(value)}
      className={`${styles.tab} ${isActive ? styles.tab_active : ''} ${className}`.trim()}
      {...props}
    >
      {icon && <span aria-hidden="true">{icon}</span>}
      {children}
    </button>
  );
});

Tab.displayName = 'ChitiTab';

/* ── Tabs.Panel ── */
export interface TabPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  children: React.ReactNode;
}

export const TabPanel = forwardRef<HTMLDivElement, TabPanelProps>(({
  value,
  children,
  className = '',
  ...props
}, ref) => {
  const { activeTab, baseId } = useTabsContext('Tabs.Panel');
  const isActive = activeTab === value;
  const tabId = `${baseId}-tab-${value}`;
  const panelId = `${baseId}-panel-${value}`;

  if (!isActive) return null;

  return (
    <div
      ref={ref}
      role="tabpanel"
      id={panelId}
      aria-labelledby={tabId}
      tabIndex={0}
      className={`${styles.tabPanel} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
});

TabPanel.displayName = 'ChitiTabPanel';

export const ChitiTabs = Object.assign(Tabs, {
  List: TabList,
  Tab: Tab,
  Panel: TabPanel,
});

export default ChitiTabs;

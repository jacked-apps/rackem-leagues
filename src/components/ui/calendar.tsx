/**
 * @fileoverview Simple Calendar Component
 * Basic calendar popup for date selection using existing UI components
 */
import React, { useState, useRef, useEffect } from 'react';
import { Button } from './button';
import { Card } from './card';
import { parseLocalDate, formatLocalDate } from '@/utils/formatters';

interface CalendarProps {
  value?: string; // ISO date string (YYYY-MM-DD)
  onChange: (date: string) => void;
  placeholder?: string;
  disabled?: boolean;
  minDate?: string; // ISO date string
  maxDate?: string; // ISO date string
  /**
   * Only these nights of the week can be picked in the popup (0 = Sunday ... 6 =
   * Saturday); every other day is greyed out. E.g. [2] for a Tuesday league.
   * Omit to allow any day.
   */
  allowedWeekdays?: number[];
  /** Specific dates (YYYY-MM-DD) greyed out in the popup, e.g. a league's weeks off. */
  disabledDates?: string[];
}

/**
 * Simple Calendar Component
 *
 * Displays a basic date input with calendar popup for visual date selection
 * Uses native HTML5 date input as fallback on mobile devices
 */
export const Calendar: React.FC<CalendarProps> = ({
  value,
  onChange,
  placeholder = 'Select date',
  disabled = false,
  minDate,
  maxDate,
  allowedWeekdays,
  disabledDates,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(
    value ? parseLocalDate(value) : null
  );
  const [viewDate, setViewDate] = useState<Date>(
    value ? parseLocalDate(value) : new Date()
  );
  const calendarRef = useRef<HTMLDivElement>(null);

  // Close calendar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);


  const handleDateSelect = (day: number) => {
    const newDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    setSelectedDate(newDate);
    onChange(formatLocalDate(newDate));
    setIsOpen(false);
  };

  // Sync view date when manual input changes. Compared inside the updater
  // (not against `viewDate` from render) so this effect never needs to re-run
  // when the user browses months — re-running would snap them back to the
  // typed date's month.
  useEffect(() => {
    if (value && selectedDate) {
      const inputDate = parseLocalDate(value);
      setViewDate(prev =>
        inputDate.getMonth() !== prev.getMonth() || inputDate.getFullYear() !== prev.getFullYear()
          ? inputDate
          : prev,
      );
    }
  }, [value, selectedDate]);

  const handleMonthNav = (direction: 'prev' | 'next') => {
    setViewDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }
      return newDate;
    });
  };

  const getDaysInMonth = (date: Date): (number | null)[] => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: (number | null)[] = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }

    return days;
  };

  const isDateDisabled = (day: number): boolean => {
    if (disabled) return true;

    const checkDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    const checkDateISO = formatLocalDate(checkDate);

    if (minDate && checkDateISO < minDate) return true;
    if (maxDate && checkDateISO > maxDate) return true;
    if (allowedWeekdays && !allowedWeekdays.includes(checkDate.getDay())) return true;
    if (disabledDates?.includes(checkDateISO)) return true;

    return false;
  };

  const isToday = (day: number): boolean => {
    const today = new Date();
    const checkDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    return (
      checkDate.getDate() === today.getDate() &&
      checkDate.getMonth() === today.getMonth() &&
      checkDate.getFullYear() === today.getFullYear()
    );
  };

  const isSelected = (day: number): boolean => {
    if (!selectedDate) return false;
    const checkDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    return (
      checkDate.getDate() === selectedDate.getDate() &&
      checkDate.getMonth() === selectedDate.getMonth() &&
      checkDate.getFullYear() === selectedDate.getFullYear()
    );
  };

  const days = getDaysInMonth(viewDate);
  const monthYear = viewDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="relative" ref={calendarRef}>
      {/* Date Input with Calendar Icon */}
      <div className="relative">
        <input
          type="date"
          value={value || ''}
          onChange={(e) => {
            const newValue = e.target.value;
            onChange(newValue);
            if (newValue) {
              setSelectedDate(parseLocalDate(newValue));
            } else {
              setSelectedDate(null);
            }
          }}
          placeholder={placeholder}
          disabled={disabled}
          min={minDate}
          max={maxDate}
          className="w-full px-4 py-3 pr-12 border border-input rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent text-lg [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-inner-spin-button]:hidden"
        />
        {/* Calendar Popup Button */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 hover:bg-muted"
        >
          📅
        </Button>
      </div>

      {/* Calendar Popup */}
      {isOpen && (
        <Card className="absolute top-full left-0 z-50 mt-2 p-4 shadow-lg bg-popover border">
          <div className="w-64">
            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleMonthNav('prev')}
              >
                ←
              </Button>
              <h3 className="font-semibold text-foreground">{monthYear}</h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleMonthNav('next')}
              >
                →
              </Button>
            </div>

            {/* Day Labels */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
                <div key={day} className="text-xs font-medium text-muted-foreground p-2 text-center">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-1">
              {days.map((day, index) => (
                <div key={index} className="aspect-square">
                  {day && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDateSelect(day)}
                      disabled={isDateDisabled(day)}
                      className={`w-full h-full p-0 text-sm ${
                        isSelected(day)
                          ? 'bg-info text-info-foreground hover:bg-info/90'
                          : isToday(day)
                          ? 'bg-info/10 text-info hover:bg-info/20'
                          : 'hover:bg-muted'
                      }`}
                    >
                      {day}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
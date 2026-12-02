import React from 'react';
import PropertiesSection from '../components/PropertiesSection';

export default function RoomsPage({ onSelectProperty, onBookViewing }) {
  return (
    <div style={{ paddingTop: '5rem' }}>
      <PropertiesSection
        onSelectProperty={onSelectProperty}
        onBookViewing={onBookViewing}
      />
    </div>
  );
}


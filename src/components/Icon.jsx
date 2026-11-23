import React from 'react';
import { asset } from '../utils/asset.js';

export default function Icon({ name, className }) {
  return <img className={className} src={asset(name + '.svg')} alt="" />;
}

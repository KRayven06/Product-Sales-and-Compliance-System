import React from 'react';

export const CustomStackedBar = (props: any) => {
  const { x, y, width, height, payload, topKey, bottomKey, topColor, bottomColor } = props;
  const topVal = payload[topKey] || 0;
  const bottomVal = payload[bottomKey] || 0;
  const total = topVal + bottomVal;
  
  if (total === 0 || height === 0 || !width || !height) return null;
  
  const topHeight = height * (topVal / total);
  const bottomHeight = height - topHeight;
  const radius = 6;
  
  // Create a unique ID for the clip path
  const id = Math.random().toString(36).substring(2, 9);
  
  // Custom path with rounded top corners and flat bottom
  const getPath = (x: number, y: number, width: number, height: number, radius: number) => {
    // If the bar is shorter than the radius, we must bound the radius
    const r = Math.min(radius, height);
    return `M${x},${y + r}
            A${r},${r},0,0,1,${x + r},${y}
            L${x + width - r},${y}
            A${r},${r},0,0,1,${x + width},${y + r}
            L${x + width},${y + height}
            L${x},${y + height}
            Z`;
  };
  
  return (
    <g>
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={getPath(x, y, width, height, radius)} />
        </clipPath>
      </defs>
      <g clipPath={`url(#clip-${id})`}>
        {topHeight > 0 && <rect x={x} y={y} width={width} height={topHeight} fill={topColor} />}
        {bottomHeight > 0 && <rect x={x} y={y + topHeight} width={width} height={bottomHeight} fill={bottomColor} />}
      </g>
    </g>
  );
};

import React, { useEffect, useState } from 'react';
import { Spin, Typography, Progress, Card, Space } from 'antd';
import { LoadingOutlined } from '@ant-design/icons';

const { Text, Title } = Typography;

/**
 * Modern minimalist loading component
 */
const LoaderComponent = () => {
  const [progress, setProgress] = useState(0);
  const [loadingText, setLoadingText] = useState('Getting things ready');
  
  // Dynamic loading messages
  const loadingMessages = [
    'Getting Editor ready',
    'Almost there',
    'Finalizing details',
    'Just a moment'
  ];

  // Simulate loading progress with dynamic text updates
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(oldProgress => {
        const newProgress = Math.min(oldProgress + Math.random() * 2.5, 99);
        
        // Update loading text based on progress
        if (newProgress > 75) {
          setLoadingText(loadingMessages[3]);
        } else if (newProgress > 50) {
          setLoadingText(loadingMessages[2]);
        } else if (newProgress > 25) {
          setLoadingText(loadingMessages[1]);
        } else {
          setLoadingText(loadingMessages[0]);
        }
        
        return newProgress;
      });
    }, 120);

    return () => {
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="flex justify-center items-center h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      <Card 
        className="w-full max-w-sm shadow-lg border-0 bg-white/80 backdrop-blur-sm"
        variant="borderless"
      >
        <div className="text-center py-8 px-2">
          <Space direction="vertical" size="large" className="w-full">
            
            {/* Modern loading spinner */}
            <div className="text-center">
              <div className="relative">
                <Spin 
                  indicator={<LoadingOutlined style={{ fontSize: 28, color: '#6366f1' }} spin />} 
                />
                <div className="absolute inset-0 rounded-full bg-indigo-500/10 animate-pulse"></div>
              </div>
              <Title level={4} className="mt-4 mb-0 text-gray-800 font-medium">
                {loadingText}
              </Title>
            </div>
            
            {/* Sleek progress indicator */}
            <div className="w-full px-4">
              <Progress 
                percent={Math.round(progress)} 
                status="active" 
                strokeColor={{
                  from: '#6366f1',
                  to: '#8b5cf6',
                }}
                trailColor="#f1f5f9"
                size="small"
                showInfo={false}
                strokeWidth={6}
              />
              <Text type="secondary" className="text-xs mt-3 block font-light tracking-wide">
                {Math.round(progress)}% complete
              </Text>
            </div>
          </Space>
        </div>
      </Card>
    </div>
  );
};

export default LoaderComponent;
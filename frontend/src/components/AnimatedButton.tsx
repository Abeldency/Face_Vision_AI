import React from 'react';
import { Button, ButtonProps } from '@mui/material';
import { styled } from '@mui/system';

const StyledButton = styled(Button)({
  borderRadius: '8px',
  fontWeight: 600,
  textTransform: 'none',
  transition: 'transform 0.2s, box-shadow 0.2s',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 12px rgba(144,202,249,0.3)',
  },
});

export const AnimatedButton: React.FC<ButtonProps> = (props) => {
  return <StyledButton {...props} />;
};

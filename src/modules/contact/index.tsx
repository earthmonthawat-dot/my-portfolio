'use client';

import React, { useState } from 'react';
import { Box, Typography, Grid, List, ListItem, ListItemIcon, ListItemText } from '@mui/material';
import { Form, Input, Button, message } from 'antd';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import RoomIcon from '@mui/icons-material/Room';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import SendOutlined from '@ant-design/icons/SendOutlined';
import { colors } from '@/theme/theme';
import SectionHeading from '@/components/atoms/SectionHeading';
import GlassPanel from '@/components/atoms/GlassPanel';

interface FormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export default function ContactModule() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const onFinish = (values: FormValues) => {
    setLoading(true);
    console.log('Contact form submission received:', values);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      message.success({
        content: 'Thank you! Your message has been sent successfully.',
        style: {
          fontFamily: 'Inter, sans-serif',
        }
      });
      form.resetFields();
    }, 1500);
  };

  const contactInfos = [
    {
      icon: <EmailIcon sx={{ color: colors.primary }} />,
      label: 'Email',
      value: 'earthmonthawat@gmail.com',
    },
    {
      icon: <PhoneIcon sx={{ color: colors.primary }} />,
      label: 'Phone',
      value: '+66 918670171',
    },
    {
      icon: <RoomIcon sx={{ color: colors.primary }} />,
      label: 'Location',
      value: 'Khon Kaen, Thailand',
    },
    {
      icon: <CheckCircleOutlineRoundedIcon sx={{ color: colors.primary }} />,
      label: 'Availability',
      value: 'Open for Full-time Roles & Freelance',
    },
  ];

  return (
    <Box sx={{ py: 2 }}>
      {/* Header */}
      <SectionHeading
        eyebrow="Let's collaborate"
        title="Get In Touch"
        description="Have an exciting project you want to build or want to hire me for your team? Shoot me a message!"
      />

      <Grid container spacing={5}>
        {/* Contact Info (MUI Layout) */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
            <Box>
              <Typography
                variant="h5"
                sx={{
                  fontFamily: 'Outfit, sans-serif',
                  fontWeight: 700,
                  color: colors.text,
                  mb: 3,
                }}
              >
                Contact Details
              </Typography>

              <List sx={{ display: 'flex', flexDirection: 'column', gap: 3, p: 0 }}>
                {contactInfos.map((info, idx) => (
                  <ListItem key={idx} sx={{ p: 0, alignItems: 'flex-start' }}>
                    <ListItemIcon sx={{ minWidth: 40, mt: 0.5 }}>{info.icon}</ListItemIcon>
                    <ListItemText
                      primary={
                        <Typography
                          sx={{
                            fontSize: '0.85rem',
                            color: colors.textSecondary,
                            fontWeight: 600,
                            fontFamily: 'Outfit, sans-serif',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                          }}
                        >
                          {info.label}
                        </Typography>
                      }
                      secondary={
                        <Typography
                          sx={{
                            fontSize: '1.05rem',
                            color: colors.text,
                            fontWeight: 500,
                            fontFamily: 'Inter, sans-serif',
                            mt: 0.5,
                          }}
                        >
                          {info.value}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            </Box>
          </Box>
        </Grid>

        {/* Contact Form (Ant Design Form) */}
        <Grid size={{ xs: 12, md: 7 }}>
          <GlassPanel sx={{ p: 4 }}>
            <Typography
              variant="h5"
              sx={{
                fontFamily: 'Outfit, sans-serif',
                fontWeight: 700,
                color: colors.text,
                mb: 4,
              }}
            >
              Send Message
            </Typography>

            <Form
              form={form}
              layout="vertical"
              name="contact-form"
              onFinish={onFinish}
              requiredMark={false}
            >
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Form.Item
                    name="name"
                    label={<span style={{ color: colors.text, fontFamily: 'Outfit', fontWeight: 500 }}>Name</span>}
                    rules={[{ required: true, message: 'Please enter your name' }]}
                  >
                    <Input
                      placeholder="John Doe"
                      style={{
                        height: 44,
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        color: colors.text,
                        borderRadius: 6,
                      }}
                    />
                  </Form.Item>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Form.Item
                    name="email"
                    label={<span style={{ color: colors.text, fontFamily: 'Outfit', fontWeight: 500 }}>Email</span>}
                    rules={[
                      { required: true, message: 'Please enter your email' },
                      { type: 'email', message: 'Please enter a valid email address' },
                    ]}
                  >
                    <Input
                      placeholder="john@example.com"
                      style={{
                        height: 44,
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        color: colors.text,
                        borderRadius: 6,
                      }}
                    />
                  </Form.Item>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Form.Item
                    name="subject"
                    label={<span style={{ color: colors.text, fontFamily: 'Outfit', fontWeight: 500 }}>Subject</span>}
                    rules={[{ required: true, message: 'Please enter a subject' }]}
                  >
                    <Input
                      placeholder="Project Proposal"
                      style={{
                        height: 44,
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        color: colors.text,
                        borderRadius: 6,
                      }}
                    />
                  </Form.Item>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Form.Item
                    name="message"
                    label={<span style={{ color: colors.text, fontFamily: 'Outfit', fontWeight: 500 }}>Message</span>}
                    rules={[{ required: true, message: 'Please enter your message' }]}
                  >
                    <Input.TextArea
                      rows={5}
                      placeholder="Hi, I would like to discuss a project..."
                      style={{
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        color: colors.text,
                        borderRadius: 6,
                        resize: 'none',
                      }}
                    />
                  </Form.Item>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={loading}
                    icon={<SendOutlined />}
                    style={{
                      height: 48,
                      width: '100%',
                      fontSize: 16,
                      fontWeight: 600,
                      backgroundColor: colors.primary,
                      borderColor: colors.primary,
                      borderRadius: 8,
                      boxShadow: '0 4px 14px rgba(99, 102, 241, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    Send Message
                  </Button>
                </Grid>
              </Grid>
            </Form>
          </GlassPanel>
        </Grid>
      </Grid>
    </Box>
  );
}

#!/bin/bash

# Quick Start Script for ZORDER_SET_ENTRY Application
# This script helps you get started quickly

echo "================================"
echo "ZORDER_SET_ENTRY - Quick Start"
echo "================================"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found!"
    echo ""
    echo "Please create .env file from .env.example:"
    echo "  cp .env.example .env"
    echo ""
    echo "Then edit .env with your SAP server details:"
    echo "  - SAP_HOST"
    echo "  - SAP_USER"
    echo "  - SAP_PASSWORD"
    echo ""
    read -p "Do you want to create .env now? (y/n) " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        cp .env.example .env
        echo "✅ Created .env file"
        echo ""
        echo "⚠️  IMPORTANT: Edit .env file with your SAP credentials before continuing!"
        echo ""
        read -p "Press Enter after you've edited .env..."
    else
        echo "❌ Cannot start without .env configuration"
        exit 1
    fi
fi

# Check if node_modules exists
if [ ! -d node_modules ]; then
    echo "📦 Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Installation failed!"
        exit 1
    fi
fi

echo ""
echo "🚀 Starting development server..."
echo ""
echo "   Application will be available at:"
echo "   👉 http://localhost:8080/index.html"
echo ""
echo "   Press Ctrl+C to stop the server"
echo ""
echo "================================"
echo ""

npm start
